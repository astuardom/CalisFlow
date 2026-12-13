import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PersistedStateV4 } from "../domain/types";
import { fetchCloudState, pushCloudState, resolveCloudStateConflict } from "../services/cloudSync";
import { getSupabaseClient, isSupabaseConfigured } from "../services/supabaseClient";

export type CloudSyncStatus = "idle" | "syncing" | "synced" | "error";

export interface UseCloudSyncResult {
  isConfigured: boolean;
  user: User | null;
  status: CloudSyncStatus;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  signInWithMagicLink: (email: string) => Promise<{ ok: boolean; message: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  signUpWithPassword: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ ok: boolean; message: string }>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<boolean>;
}

export function useCloudSync(
  localState: PersistedStateV4,
  onApplyRemoteState: (remote: PersistedStateV4) => void
): UseCloudSyncResult {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<CloudSyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const localStateRef = useRef(localState);
  localStateRef.current = localState;
  const applyingRemoteRef = useRef(false);
  const initialSyncedUserRef = useRef<string | null>(null);

  const syncForUser = useCallback(
    async (targetUser: User): Promise<boolean> => {
      const client = getSupabaseClient();
      if (!client) return false;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return false;
      }

      setStatus("syncing");
      setErrorMessage(null);
      try {
        const remote = await fetchCloudState(client, targetUser.id);
        const resolution = resolveCloudStateConflict(localStateRef.current, remote);

        if (resolution.winner === "remote") {
          applyingRemoteRef.current = true;
          onApplyRemoteState(resolution.state);
          window.setTimeout(() => {
            applyingRemoteRef.current = false;
          }, 500);
        } else if (localStateRef.current.onboardingCompleted) {
          await pushCloudState(client, targetUser.id, localStateRef.current);
        }

        setStatus("synced");
        setLastSyncedAt(new Date().toISOString());
        return true;
      } catch (err) {
        setStatus("error");
        setErrorMessage(
          err instanceof Error ? err.message : "No se pudo sincronizar con Supabase."
        );
        return false;
      }
    },
    [onApplyRemoteState]
  );

  // Listen to Supabase Auth session
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (!active) return;
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      if (nextUser && initialSyncedUserRef.current !== nextUser.id) {
        initialSyncedUserRef.current = nextUser.id;
        void syncForUser(nextUser);
      }
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser && initialSyncedUserRef.current !== nextUser.id) {
        initialSyncedUserRef.current = nextUser.id;
        void syncForUser(nextUser);
      }
      if (!nextUser) {
        initialSyncedUserRef.current = null;
        setStatus("idle");
        setLastSyncedAt(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [syncForUser]);

  // Debounced auto-push whenever local state updates for a signed-in user
  useEffect(() => {
    if (!user || !localState.onboardingCompleted || applyingRemoteRef.current) return;
    const client = getSupabaseClient();
    if (!client) return;

    const timerId = window.setTimeout(() => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      setStatus("syncing");
      pushCloudState(client, user.id, localStateRef.current)
        .then(() => {
          setStatus("synced");
          setLastSyncedAt(new Date().toISOString());
          setErrorMessage(null);
        })
        .catch((err) => {
          setStatus("error");
          setErrorMessage(
            err instanceof Error ? err.message : "Error al guardar en la nube."
          );
        });
    }, 1800);

    return () => window.clearTimeout(timerId);
  }, [localState, user]);

  const signInWithMagicLink = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: "Supabase no está configurado en este entorno." };
    }
    const { error } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) return { ok: false, message: error.message };
    return {
      ok: true,
      message: "Revisa tu correo: te enviamos un enlace mágico para iniciar sesión.",
    };
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: "Supabase no está configurado en este entorno." };
    }
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: "Sesión iniciada. Sincronizando tu progreso..." };
  }, []);

  const signUpWithPassword = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: "Supabase no está configurado en este entorno." };
      }
      const cleanName = displayName?.trim().slice(0, 40);
      const { error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: cleanName ? { display_name: cleanName } : undefined,
        },
      });
      if (error) return { ok: false, message: error.message };
      return {
        ok: true,
        message: "Cuenta creada. Si tu proyecto pide confirmación, revisa tu correo.",
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) return;
    await client.auth.signOut();
    setUser(null);
    setStatus("idle");
    setLastSyncedAt(null);
  }, []);

  const syncNow = useCallback(async () => {
    if (!user) return false;
    return syncForUser(user);
  }, [syncForUser, user]);

  return {
    isConfigured: isSupabaseConfigured,
    user,
    status,
    lastSyncedAt,
    errorMessage,
    signInWithMagicLink,
    signInWithPassword,
    signUpWithPassword,
    signOut,
    syncNow,
  };
}
