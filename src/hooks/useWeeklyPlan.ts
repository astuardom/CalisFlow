import { useMemo } from "react";
import { calculateBiometrics } from "../domain/biometrics";
import { filterByUserEquipment } from "../domain/exerciseFilter";
import { generateWeeklyPlan } from "../domain/planGenerator";
import type { BiometricsResult, Exercise, UserProfile, WorkoutDay } from "../domain/types";

interface UseWeeklyPlanResult {
  biometrics: BiometricsResult;
  filteredPool: Exercise[];
  weeklyPlan: WorkoutDay[];
}

export function useWeeklyPlan(
  allExercises: Exercise[],
  profile: UserProfile,
  selectedWeek: number,
  swappedExercises: Record<string, string>,
  intensityOffset: number = 0
): UseWeeklyPlanResult {
  const biometrics = useMemo(() => calculateBiometrics(profile), [profile]);

  const filteredPool = useMemo(
    () => filterByUserEquipment(allExercises, profile.equipment, profile.level),
    [allExercises, profile.equipment, profile.level]
  );

  const weeklyPlan = useMemo(
    () =>
      generateWeeklyPlan({
        pool: filteredPool,
        profile,
        biometrics,
        week: selectedWeek,
        swappedExercises,
        intensityOffset,
      }),
    [filteredPool, profile, biometrics, selectedWeek, swappedExercises, intensityOffset]
  );

  return { biometrics, filteredPool, weeklyPlan };
}
