import type { PersistedStateV4 } from "../domain/types";
import { sanitizePersistedEnvelope } from "./storage";

export const MAX_BACKUP_BYTES = 256 * 1024;
const FORBIDDEN_JSON_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function exportStateAsJson(state: PersistedStateV4): string {
  return JSON.stringify(
    {
      app: "CalisFlow",
      exportedAt: new Date().toISOString(),
      ...state,
    },
    null,
    2
  );
}

export function downloadStateBackup(state: PersistedStateV4): void {
  const content = exportStateAsJson(state);
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `calisflow-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Parse JSON backups with strict size cap and prototype-pollution key filtering
export function parseImportedBackup(rawText: string): PersistedStateV4 | null {
  if (!rawText || rawText.length > MAX_BACKUP_BYTES) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(rawText, (key, value) =>
      FORBIDDEN_JSON_KEYS.has(key) ? undefined : value
    );
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (!obj.profile || typeof obj.profile !== "object" || Array.isArray(obj.profile)) {
      return null;
    }
    return sanitizePersistedEnvelope(obj);
  } catch {
    return null;
  }
}
