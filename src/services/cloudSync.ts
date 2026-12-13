import type { SupabaseClient } from "@supabase/supabase-js";
import type { PersistedStateV4 } from "../domain/types";
import { sanitizePersistedEnvelope } from "./storage";

const TABLE_NAME = "calisflow_user_state";

interface CloudStateRow {
  user_id: string;
  schema_version: number;
  state: Record<string, unknown>;
  client_updated_at: string;
  updated_at: string;
}

export function resolveCloudStateConflict(
  local: PersistedStateV4,
  remote: PersistedStateV4 | null
): { winner: "local" | "remote"; state: PersistedStateV4 } {
  if (!remote) {
    return { winner: "local", state: local };
  }

  // If local never finished onboarding, prefer remote cloud backup
  if (!local.onboardingCompleted && remote.onboardingCompleted) {
    return { winner: "remote", state: remote };
  }

  const localTs = Date.parse(local.updatedAt) || 0;
  const remoteTs = Date.parse(remote.updatedAt) || 0;

  if (remoteTs > localTs) {
    return { winner: "remote", state: remote };
  }

  return { winner: "local", state: local };
}

export async function fetchCloudState(
  client: SupabaseClient,
  userId: string
): Promise<PersistedStateV4 | null> {
  const { data, error } = await client
    .from(TABLE_NAME)
    .select("user_id, schema_version, state, client_updated_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle<CloudStateRow>();

  if (error) {
    throw new Error(error.message);
  }
  if (!data || !data.state) {
    return null;
  }

  const sanitized = sanitizePersistedEnvelope(data.state);
  return {
    ...sanitized,
    updatedAt: data.client_updated_at || data.updated_at || sanitized.updatedAt,
  };
}

export async function pushCloudState(
  client: SupabaseClient,
  userId: string,
  state: PersistedStateV4
): Promise<void> {
  const payload = {
    user_id: userId,
    schema_version: state.schemaVersion,
    state,
    client_updated_at: state.updatedAt || new Date().toISOString(),
  };

  const { error } = await client.from(TABLE_NAME).upsert(payload, { onConflict: "user_id" });
  if (error) {
    throw new Error(error.message);
  }
}
