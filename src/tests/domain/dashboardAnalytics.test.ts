import { describe, expect, it } from "vitest";
import { FALLBACK_EXERCISES } from "../../data/fallbackCatalog";
import { calculateBiometrics } from "../../domain/biometrics";
import {
  calculateProgramProgress,
  calculateProteinTargetGrams,
  calculateWeeklyMuscleBalance,
  generateCoachInsights,
} from "../../domain/dashboardAnalytics";
import { filterByUserEquipment } from "../../domain/exerciseFilter";
import { createDefaultHydrationState, getHydrationSummary } from "../../domain/hydration";
import { generateWeeklyPlan } from "../../domain/planGenerator";
import { createDefaultProfile } from "../../domain/profileRules";
import { createInitialPersistedState } from "../../services/storage";

describe("dashboardAnalytics", () => {
  it("calculates protein target according to weight and goal", () => {
    const base = createDefaultProfile();
    const muscleGrams = calculateProteinTargetGrams({ ...base, weight: 80, goal: "muscle" });
    const mobilityGrams = calculateProteinTargetGrams({ ...base, weight: 80, goal: "mobility" });

    expect(muscleGrams).toBe(144);
    expect(mobilityGrams).toBe(104);
  });

  it("computes 4-week program progress percentage accurately", () => {
    const stats = calculateProgramProgress(4, ["W1-D1", "W1-D2", "W1-D3", "W1-D4"]);
    expect(stats.totalProgramSessions).toBe(16);
    expect(stats.completedCount).toBe(4);
    expect(stats.percent).toBe(25);
  });

  it("aggregates weekly muscle balance across movement patterns", () => {
    const profile = createDefaultProfile();
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, profile.equipment, profile.level);
    const bio = calculateBiometrics(profile);
    const plan = generateWeeklyPlan({ pool, profile, biometrics: bio, week: 1, swappedExercises: {} });

    const balance = calculateWeeklyMuscleBalance(plan);
    expect(balance).toHaveLength(5);
    expect(balance.some((item) => item.sets > 0)).toBe(true);
    expect(Math.max(...balance.map((item) => item.percent))).toBe(100);
  });

  it("generates contextual coach insights for hydration, recovery, RPE, and injuries", () => {
    const profile = {
      ...createDefaultProfile(),
      sleep: "under_6" as const,
      smoking: "daily" as const,
      injuries: ["knees" as const],
    };
    const biometrics = calculateBiometrics(profile);
    const progress = { ...createInitialPersistedState().progress, intensityOffset: 1 };
    const hydrationSummary = getHydrationSummary(
      createDefaultHydrationState(),
      new Date(2026, 11, 13, 12, 0)
    );

    const insights = generateCoachInsights({
      profile,
      biometrics,
      progress,
      hydrationSummary,
      activeDayCompleted: false,
    });

    expect(insights.length).toBeGreaterThanOrEqual(3);
    expect(insights.some((i) => i.id === "hydration-due")).toBe(true);
    expect(insights.some((i) => i.id === "recovery-low")).toBe(true);
    expect(insights.some((i) => i.id === "rpe-active")).toBe(true);
    expect(insights.some((i) => i.id === "injury-guard")).toBe(true);
  });
});
