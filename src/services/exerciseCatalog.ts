import { API_BASE, RAW_BASE } from "../data/constants";
import { FALLBACK_EXERCISES } from "../data/fallbackCatalog";
import { isStrictCalisthenicsNoMachine } from "../domain/exerciseFilter";
import type { CatalogSource, Exercise } from "../domain/types";
import { isSafeHttpsUrl } from "./mediaFallback";

export const CATALOG_CACHE_KEY = "calisflow_catalog_cache_v1";
export const CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

interface CachedCatalogEnvelope {
  cachedAt: number;
  exercises: Exercise[];
}

export interface CatalogLoadResult {
  exercises: Exercise[];
  source: CatalogSource;
  isStale: boolean;
}

function normalizeRawExercise(item: unknown): Exercise | null {
  if (!item || typeof item !== "object") return null;
  const raw = item as Record<string, unknown>;
  const id = raw.id !== undefined && raw.id !== null ? String(raw.id).trim() : "";
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const muscle = typeof raw.muscle === "string" ? raw.muscle.trim() : "";

  if (!id || !name || !muscle) return null;

  const gifUrl = typeof raw.gifUrl === "string" && isSafeHttpsUrl(raw.gifUrl) ? raw.gifUrl : "";
  const instructions = Array.isArray(raw.instructions)
    ? raw.instructions.filter((step): step is string => typeof step === "string" && step.trim().length > 0)
    : [];

  return {
    id,
    name,
    slug: typeof raw.slug === "string" ? raw.slug : id,
    muscle,
    bodyPart: typeof raw.bodyPart === "string" ? raw.bodyPart : muscle,
    equipment: typeof raw.equipment === "string" ? raw.equipment : "bodyweight",
    category: typeof raw.category === "string" ? raw.category : undefined,
    gifUrl,
    file: typeof raw.file === "string" ? raw.file : undefined,
    instructions,
  };
}

function extractExercisesList(data: unknown): Exercise[] {
  const list = Array.isArray(data)
    ? data
    : data && typeof data === "object" && Array.isArray((data as { exercises?: unknown }).exercises)
      ? ((data as { exercises: unknown[] }).exercises)
      : [];

  return list
    .map(normalizeRawExercise)
    .filter((ex): ex is Exercise => ex !== null && isStrictCalisthenicsNoMachine(ex, true));
}

async function fetchJsonWithTimeout(url: string, fetchImpl: typeof fetch): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return await response.json();
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}

async function fetchFromBase(baseUrl: string, fetchImpl: typeof fetch): Promise<Exercise[]> {
  const [bodyweightRes, bandRes] = await Promise.all([
    fetchJsonWithTimeout(`${baseUrl}/api/es/equipment/bodyweight.json`, fetchImpl),
    fetchJsonWithTimeout(`${baseUrl}/api/es/equipment/band.json`, fetchImpl).catch(() => ({
      exercises: [],
    })),
  ]);

  const merged = [...extractExercisesList(bodyweightRes), ...extractExercisesList(bandRes)];
  const uniqueMap = new Map<string, Exercise>();

  for (const exercise of merged) {
    if (exercise.gifUrl) {
      uniqueMap.set(exercise.id, exercise);
    }
  }

  const exercises = Array.from(uniqueMap.values());
  if (exercises.length === 0) {
    throw new Error("Empty exercise catalog response");
  }
  return exercises;
}

export function readCachedCatalog(
  storage: Pick<Storage, "getItem"> = window.localStorage,
  now: number = Date.now()
): { exercises: Exercise[]; isStale: boolean } | null {
  try {
    const raw = storage.getItem(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCatalogEnvelope;
    if (!Array.isArray(parsed.exercises) || parsed.exercises.length === 0) return null;
    // Re-sanitize cached exercises to defend against tampered localStorage entries
    const sanitized = extractExercisesList(parsed.exercises);
    if (sanitized.length === 0) return null;
    const isStale = !parsed.cachedAt || now - parsed.cachedAt > CATALOG_TTL_MS;
    return { exercises: sanitized, isStale };
  } catch {
    return null;
  }
}

function writeCachedCatalog(
  exercises: Exercise[],
  storage: Pick<Storage, "setItem"> = window.localStorage,
  now: number = Date.now()
): void {
  try {
    const envelope: CachedCatalogEnvelope = { cachedAt: now, exercises };
    storage.setItem(CATALOG_CACHE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore quota limits
  }
}

export async function fetchRemoteExerciseCatalog(
  fetchImpl: typeof fetch = globalThis.fetch.bind(globalThis),
  storage: Pick<Storage, "setItem"> = window.localStorage
): Promise<Exercise[]> {
  try {
    const exercises = await fetchFromBase(API_BASE, fetchImpl);
    writeCachedCatalog(exercises, storage);
    return exercises;
  } catch {
    const mirrored = await fetchFromBase(RAW_BASE, fetchImpl);
    writeCachedCatalog(mirrored, storage);
    return mirrored;
  }
}

export async function loadExerciseCatalogWithFallback(options?: {
  fetchImpl?: typeof fetch;
  storage?: Pick<Storage, "getItem" | "setItem">;
  forceRefresh?: boolean;
}): Promise<CatalogLoadResult> {
  const fetchImpl = options?.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const storage = options?.storage ?? window.localStorage;

  if (!options?.forceRefresh) {
    const cached = readCachedCatalog(storage);
    if (cached && !cached.isStale) {
      return { exercises: cached.exercises, source: "cache", isStale: false };
    }
  }

  try {
    const remote = await fetchRemoteExerciseCatalog(fetchImpl, storage);
    return { exercises: remote, source: "network", isStale: false };
  } catch {
    const cached = readCachedCatalog(storage);
    if (cached) {
      return { exercises: cached.exercises, source: "cache", isStale: true };
    }
    return { exercises: FALLBACK_EXERCISES, source: "fallback", isStale: true };
  }
}
