import { useCallback, useEffect, useState } from "react";
import type { CatalogSource, CatalogStatus, Exercise } from "../domain/types";
import {
  fetchRemoteExerciseCatalog,
  loadExerciseCatalogWithFallback,
  readCachedCatalog,
} from "../services/exerciseCatalog";

export interface UseExerciseCatalogResult {
  exercises: Exercise[];
  status: CatalogStatus;
  source: CatalogSource;
  reloadCatalog: () => Promise<void>;
}

export function useExerciseCatalog(): UseExerciseCatalogResult {
  const [exercises, setExercises] = useState<Exercise[]>(() => {
    const cached = readCachedCatalog();
    return cached?.exercises ?? [];
  });
  const [status, setStatus] = useState<CatalogStatus>(() =>
    readCachedCatalog() ? "ready" : "loading"
  );
  const [source, setSource] = useState<CatalogSource>(() =>
    readCachedCatalog() ? "cache" : "network"
  );

  const load = useCallback(async (forceRefresh: boolean = false) => {
    if (forceRefresh) {
      setStatus("loading");
    }

    const result = await loadExerciseCatalogWithFallback({ forceRefresh });
    setExercises(result.exercises);
    setSource(result.source);
    setStatus("ready");

    if (result.source === "cache" && result.isStale && !forceRefresh) {
      fetchRemoteExerciseCatalog()
        .then((fresh) => {
          setExercises(fresh);
          setSource("network");
        })
        .catch(() => {
          // Keep stale cache silently when offline
        });
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadExerciseCatalogWithFallback().then((result) => {
      if (!active) return;
      setExercises(result.exercises);
      setSource(result.source);
      setStatus("ready");

      if (result.source === "cache" && result.isStale) {
        fetchRemoteExerciseCatalog()
          .then((fresh) => {
            if (!active) return;
            setExercises(fresh);
            setSource("network");
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const reloadCatalog = useCallback(async () => {
    await load(true);
  }, [load]);

  return { exercises, status, source, reloadCatalog };
}
