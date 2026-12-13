import { describe, expect, it, vi } from "vitest";
import { FALLBACK_EXERCISES } from "../../data/fallbackCatalog";
import {
  CATALOG_CACHE_KEY,
  loadExerciseCatalogWithFallback,
} from "../../services/exerciseCatalog";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe("exerciseCatalog resilience", () => {
  it("returns fresh cache without invoking network", async () => {
    const storage = createMemoryStorage({
      [CATALOG_CACHE_KEY]: JSON.stringify({
        cachedAt: Date.now(),
        exercises: FALLBACK_EXERCISES.slice(0, 3),
      }),
    });
    const fetchSpy = vi.fn();

    const result = await loadExerciseCatalogWithFallback({
      fetchImpl: fetchSpy as unknown as typeof fetch,
      storage,
    });

    expect(result.source).toBe("cache");
    expect(result.exercises).toHaveLength(3);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("falls back to offline curated catalog when both CDN and mirror fail", async () => {
    const storage = createMemoryStorage();
    const failingFetch = vi.fn().mockRejectedValue(new Error("Offline"));

    const result = await loadExerciseCatalogWithFallback({
      fetchImpl: failingFetch as unknown as typeof fetch,
      storage,
    });

    expect(result.source).toBe("fallback");
    expect(result.exercises.length).toBeGreaterThanOrEqual(20);
  });
});
