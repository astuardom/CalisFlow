import { API_BASE, RAW_BASE } from "../data/constants";
import type { Exercise } from "../domain/types";

const ALLOWED_MEDIA_PREFIXES = [
  `${API_BASE}/`,
  `${RAW_BASE}/`,
  "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@",
  "https://raw.githubusercontent.com/JahelCuadrado/ExerciseGymGifsDB/",
];

const SAFE_RELATIVE_MEDIA_PATH = /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)*\.(?:gif|webp|png|jpe?g)$/i;

// Restrict external media URLs strictly to trusted exercise catalog prefixes
export function isSafeHttpsUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const normalized = parsed.href;
    if (normalized.includes("..") || normalized.includes("\\")) return false;
    return ALLOWED_MEDIA_PREFIXES.some((prefix) => normalized.startsWith(prefix));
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
    if (
      cleanPath &&
      !cleanPath.includes("..") &&
      SAFE_RELATIVE_MEDIA_PATH.test(cleanPath)
    ) {
      const rawUrl = `${RAW_BASE}/${cleanPath}`;
      if (isSafeHttpsUrl(rawUrl) && !candidates.includes(rawUrl)) {
        candidates.push(rawUrl);
      }
    }
  }

  return candidates;
}
