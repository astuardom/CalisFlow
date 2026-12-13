import type { PersistedStateV4 } from "../domain/types";
import { sanitizePersistedEnvelope } from "./storage";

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

export function parseImportedBackup(rawText: string): PersistedStateV4 | null {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || !parsed.profile) {
      return null;
    }
    return sanitizePersistedEnvelope(parsed);
  } catch {
    return null;
  }
}
