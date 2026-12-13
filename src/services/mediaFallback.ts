import { RAW_BASE } from "../data/constants";
import type { Exercise } from "../domain/types";

export function isSafeHttpsUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function buildMediaCandidates(exercise: Pick<Exercise, "gifUrl" | "file">): string[] {
  const candidates: string[] = [];

  if (isSafeHttpsUrl(exercise.gifUrl)) {
    candidates.push(exercise.gifUrl);
  }

  if (exercise.file) {
    const cleanPath = exercise.file.replace(/^\/+/, "");
    if (cleanPath && !cleanPath.includes("..")) {
      const rawUrl = `${RAW_BASE}/${cleanPath}`;
      if (isSafeHttpsUrl(rawUrl) && !candidates.includes(rawUrl)) {
        candidates.push(rawUrl);
      }
    }
  }

  return candidates;
}
