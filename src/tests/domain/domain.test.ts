import { describe, expect, it } from "vitest";
import { FALLBACK_EXERCISES } from "../../data/fallbackCatalog";
import { calculateBiometrics, sanitizeBiometricValue } from "../../domain/biometrics";
import {
  filterByUserEquipment,
  filterLibraryExercises,
  isStrictCalisthenicsNoMachine,
} from "../../domain/exerciseFilter";
import { getHomePropTip } from "../../domain/homeTips";
import { getInjuryWarning, isContraindicatedForInjuries } from "../../domain/injuryRules";
import {
  buildWorkoutSteps,
  findSwapCandidates,
  generateWeeklyPlan,
  isTimeBasedExercise,
} from "../../domain/planGenerator";
import {
  clampDayIndex,
  createDefaultProfile,
  toggleEquipmentOption,
  toggleInjuryOption,
} from "../../domain/profileRules";
import {
  applySessionRpeFeedback,
  calculateStreakFromDates,
  logWeightEntry,
  recordCompletedSession,
} from "../../domain/progressRules";
import { findProgressionVariant } from "../../domain/progressions";
import type { Exercise } from "../../domain/types";
import { exportStateAsJson, parseImportedBackup } from "../../services/backup";
import { buildCalendarIcsContent } from "../../services/calendarExport";
import { createInitialPersistedState } from "../../services/storage";

describe("biometrics", () => {
  it("clamps negative or out-of-range biometric inputs safely", () => {
    expect(sanitizeBiometricValue("height", -180)).toBe(175);
    expect(sanitizeBiometricValue("height", 10)).toBe(130);
    expect(sanitizeBiometricValue("weight", 500)).toBe(220);
    expect(sanitizeBiometricValue("age", "32")).toBe(32);
  });

  it("adjusts calories by goal and recovery rest by lifestyle habits", () => {
    const base = createDefaultProfile();
    const loss = calculateBiometrics({ ...base, goal: "weight_loss", sleep: "under_6", smoking: "daily" });
    const muscle = calculateBiometrics({ ...base, goal: "muscle", sleep: "over_7", smoking: "no", alcohol: "never" });

    expect(muscle.calories).toBeGreaterThan(loss.calories);
    expect(loss.recovery).toBeLessThan(muscle.recovery);
    expect(loss.recommendedRest).toBe(50);
    expect(muscle.recommendedRest).toBe(30);
  });
});

describe("profileRules", () => {
  it("keeps 'none' mutually exclusive with specific injuries", () => {
    expect(toggleInjuryOption(["none"], "knees")).toEqual(["knees"]);
    expect(toggleInjuryOption(["knees", "wrists"], "none")).toEqual(["none"]);
    expect(toggleInjuryOption(["knees"], "knees")).toEqual(["none"]);
  });

  it("allows multi-selecting floor together with any combination of home equipment", () => {
    expect(toggleEquipmentOption(["floor"], "chair")).toEqual(["floor", "chair"]);
    expect(toggleEquipmentOption(["floor", "chair"], "wall")).toEqual(["floor", "chair", "wall"]);
    expect(toggleEquipmentOption(["floor", "chair", "wall"], "floor")).toEqual(["chair", "wall"]);
    expect(toggleEquipmentOption(["chair"], "chair")).toEqual(["floor"]);
  });

  it("clamps selected day index when daysPerWeek decreases", () => {
    expect(clampDayIndex(5, 3)).toBe(2);
    expect(clampDayIndex(-1, 4)).toBe(0);
  });
});

describe("exerciseFilter", () => {
  it("does not ban legitimate words containing 'ring' or 'ball' substrings", () => {
    const hamstringExercise: Exercise = {
      id: "ex-1",
      name: "Hamstring Bridge",
      slug: "hamstring-bridge",
      muscle: "hamstrings",
      bodyPart: "legs",
      equipment: "bodyweight",
      gifUrl: "https://example.com/hamstring.gif",
      instructions: ["Push through the ball of foot while lowering slowly during the set."],
    };
    const ringExercise: Exercise = {
      id: "ex-2",
      name: "Gymnastic Rings Dip",
      slug: "ring-dip",
      muscle: "triceps",
      bodyPart: "arms",
      equipment: "bodyweight",
      gifUrl: "https://example.com/ring.gif",
      instructions: ["Hold the rings tight."],
    };

    expect(isStrictCalisthenicsNoMachine(hamstringExercise, false)).toBe(true);
    expect(isStrictCalisthenicsNoMachine(ringExercise, false)).toBe(false);
  });

  it("filters equipment strictly using explicit level parameter", () => {
    const floorOnly = filterByUserEquipment(FALLBACK_EXERCISES, ["floor"], "beginner");
    expect(floorOnly.some((e) => e.slug.includes("bench-dip"))).toBe(false);
    expect(floorOnly.some((e) => e.slug.includes("wall-sit"))).toBe(false);
    expect(floorOnly.some((e) => e.slug.includes("chin-up"))).toBe(false);
    expect(floorOnly.some((e) => e.slug.includes("push-up"))).toBe(true);

    const withWall = filterByUserEquipment(FALLBACK_EXERCISES, ["wall"], "beginner");
    expect(withWall.some((e) => e.slug.includes("wall-sit"))).toBe(true);
  });

  it("matches accented and unaccented queries in library filter", () => {
    const results = filterLibraryExercises(FALLBACK_EXERCISES, "all", "flexion");
    expect(results.length).toBeGreaterThan(0);
  });
});

describe("injuryRules and homeTips", () => {
  it("matches Spanish accented exercise names for wrist warnings", () => {
    const flexion: Exercise = {
      id: "ex-flex",
      name: "Flexión clásica",
      slug: "classic",
      muscle: "pectorals",
      bodyPart: "chest",
      equipment: "bodyweight",
      gifUrl: "",
      instructions: [],
    };
    expect(getInjuryWarning(flexion, ["wrists"])).toContain("muñecas");
  });

  it("marks jumping exercises as contraindicated for knee injuries", () => {
    const jumpEx = FALLBACK_EXERCISES.find((e) => e.slug === "jumping-jacks")!;
    expect(isContraindicatedForInjuries(jumpEx, ["knees"])).toBe(true);
    expect(isContraindicatedForInjuries(jumpEx, ["none"])).toBe(false);
  });

  it("never suggests chair or table when user only selected floor", () => {
    const benchEx = FALLBACK_EXERCISES.find((e) => e.muscle === "triceps")!;
    const tip = getHomePropTip(benchEx, ["floor"]);
    expect(tip.toLowerCase()).not.toContain("silla");
    expect(tip.toLowerCase()).not.toContain("mesa");
  });
});

describe("planGenerator", () => {
  it("scales exercise count according to sessionMinutes and avoids knee-impact jumps", () => {
    const profile = {
      ...createDefaultProfile(),
      sessionMinutes: 45,
      injuries: ["knees" as const],
    };
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, profile.equipment, profile.level);
    const bio = calculateBiometrics(profile);

    const shortPlan = generateWeeklyPlan({
      pool,
      profile: { ...profile, sessionMinutes: 15 },
      biometrics: bio,
      week: 1,
      swappedExercises: {},
    });
    const longPlan = generateWeeklyPlan({
      pool,
      profile,
      biometrics: bio,
      week: 1,
      swappedExercises: {},
    });

    expect(shortPlan[0].exercises.length).toBe(3);
    expect(longPlan[0].exercises.length).toBe(6);

    const allPlannedSlugs = longPlan.flatMap((d) => d.exercises.map((e) => e.slug));
    expect(allPlannedSlugs).not.toContain("jumping-jacks");
  });

  it("detects isometric exercises like wall-sit and hollow-hold as time-based", () => {
    const wallSit = FALLBACK_EXERCISES.find((e) => e.slug === "wall-sit-hold")!;
    const hollow = FALLBACK_EXERCISES.find((e) => e.slug === "hollow-body-hold")!;
    const squat = FALLBACK_EXERCISES.find((e) => e.slug === "bodyweight-squat")!;

    expect(isTimeBasedExercise(wallSit)).toBe(true);
    expect(isTimeBasedExercise(hollow)).toBe(true);
    expect(isTimeBasedExercise(squat)).toBe(false);
  });

  it("excludes all exercises already assigned in the same day when finding swap candidates", () => {
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, ["chair", "wall"], "intermediate");
    const excluded = pool.slice(0, 4).map((e) => e.id);
    const candidates = findSwapCandidates(pool, "quads", excluded, ["none"]);
    expect(candidates.every((c) => !excluded.includes(c.id))).toBe(true);
  });

  it("applies ladder scheme according to trainingStyle and keeps time-based exercises straight", () => {
    const base = createDefaultProfile();
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, base.equipment, base.level);
    const bio = calculateBiometrics(base);

    const hybridDay = generateWeeklyPlan({
      pool,
      profile: { ...base, trainingStyle: "hybrid" },
      biometrics: bio,
      week: 1,
      swappedExercises: {},
    })[0];
    expect(hybridDay.exercises[0].scheme).toBe("ladder");
    expect(hybridDay.exercises[0].ladderRungs).toEqual([2, 3, 4]);
    expect(hybridDay.exercises.slice(1).every((ex) => ex.scheme === "straight")).toBe(true);

    const ladderDay = generateWeeklyPlan({
      pool,
      profile: { ...base, trainingStyle: "ladder" },
      biometrics: bio,
      week: 2,
      swappedExercises: {},
    })[0];
    ladderDay.exercises.forEach((ex) => {
      if (ex.isTimeBased) {
        expect(ex.scheme).toBe("straight");
      } else {
        expect(ex.scheme).toBe("ladder");
        expect(ex.ladderRungs).toEqual([2, 3, 4, 5]);
      }
    });

    const classicDay = generateWeeklyPlan({
      pool,
      profile: { ...base, trainingStyle: "classic" },
      biometrics: bio,
      week: 1,
      swappedExercises: {},
    })[0];
    expect(classicDay.exercises.every((ex) => ex.scheme === "straight")).toBe(true);
  });

  it("flattens ladder and straight exercises into atomic workout steps with rung micro-rests", () => {
    const base = createDefaultProfile();
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, base.equipment, base.level);
    const bio = calculateBiometrics(base);
    const day = generateWeeklyPlan({
      pool,
      profile: { ...base, trainingStyle: "hybrid", sessionMinutes: 15 },
      biometrics: bio,
      week: 1,
      swappedExercises: {},
    })[0];

    const steps = buildWorkoutSteps(day);
    // First exercise is ladder [2,3,4] x 2 rounds = 6 steps
    expect(steps[0].targetReps).toBe(2);
    expect(steps[0].restKind).toBe("rung");
    expect(steps[0].restAfterSeconds).toBeLessThanOrEqual(20);
    expect(steps[0].needsTransitionPrep).toBe(true);
    expect(steps[1].targetReps).toBe(3);
    expect(steps[1].needsTransitionPrep).toBe(false);
    expect(steps[2].restKind).toBe("set");
    expect(steps[5].restKind).toBe("exercise");
    expect(steps[steps.length - 1].restKind).toBe("none");
    expect(steps[steps.length - 1].restAfterSeconds).toBe(0);
  });
});

describe("progressRules", () => {
  it("calculates real consecutive day streaks and resets after gaps", () => {
    const ref = new Date(2026, 11, 11);
    expect(calculateStreakFromDates(["2026-12-09", "2026-12-10", "2026-12-11"], ref)).toBe(3);
    expect(calculateStreakFromDates(["2026-12-05", "2026-12-06"], ref)).toBe(0);
  });

  it("does not inflate streak when completing multiple sessions on the same day", () => {
    const now = new Date(2026, 11, 11);
    const emptyProgress = createInitialPersistedState().progress;
    const r1 = recordCompletedSession(emptyProgress, "W1-D1", { dayTitle: "Día 1", durationSeconds: 900, totalBlocks: 10 }, now);
    const r2 = recordCompletedSession(r1.progress, "W1-D2", { dayTitle: "Día 2", durationSeconds: 1200, totalBlocks: 12 }, now);

    expect(r2.progress.completedSessions).toEqual(["W1-D1", "W1-D2"]);
    expect(r2.progress.streak).toBe(1);
    expect(r2.progress.bestStreak).toBe(1);
    expect(r2.progress.totalMinutesTrained).toBe(35);
    expect(r2.progress.history).toHaveLength(2);
  });

  it("calibrates intensityOffset via RPE feedback and scales subsequent plans", () => {
    const now = new Date(2026, 11, 11);
    const baseProgress = createInitialPersistedState().progress;
    const { progress, historyId } = recordCompletedSession(baseProgress, "W1-D1", { dayTitle: "Empuje" }, now);

    const easier = applySessionRpeFeedback(progress, historyId, "easy");
    expect(easier.intensityOffset).toBe(1);
    expect(easier.history[0].rpe).toBe("easy");

    const harder = applySessionRpeFeedback(easier, historyId, "hard");
    expect(harder.intensityOffset).toBe(0);

    const profile = { ...createDefaultProfile(), trainingStyle: "classic" as const };
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, profile.equipment, profile.level);
    const bio = calculateBiometrics(profile);

    const basePlan = generateWeeklyPlan({ pool, profile, biometrics: bio, week: 1, swappedExercises: {}, intensityOffset: 0 })[0];
    const boostedPlan = generateWeeklyPlan({ pool, profile, biometrics: bio, week: 1, swappedExercises: {}, intensityOffset: 2 })[0];

    expect(boostedPlan.exercises[0].targetReps!).toBeGreaterThan(basePlan.exercises[0].targetReps!);
  });

  it("logs and deduplicates daily weight entries", () => {
    const d1 = new Date(2026, 11, 10);
    const d2 = new Date(2026, 11, 11);
    let log = logWeightEntry([], 76.4, d1);
    log = logWeightEntry(log, 76.1, d1);
    log = logWeightEntry(log, 75.8, d2);

    expect(log).toEqual([
      { date: "2026-12-10", weight: 76.1 },
      { date: "2026-12-11", weight: 75.8 },
    ]);
  });
});

describe("progressions, mobility blocks, calendar .ics, and JSON backup", () => {
  it("finds easier and harder variants within the user's home pool", () => {
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, ["chair"], "intermediate");
    const standardPushup = pool.find((ex) => ex.slug === "push-up")!;

    const easier = findProgressionVariant(standardPushup, "easier", pool, [standardPushup.id], ["none"]);
    expect(easier?.slug).toBe("incline-push-up-bench");
  });

  it("injects injury-aware warmup and cooldown blocks into workout steps", () => {
    const base = createDefaultProfile();
    const pool = filterByUserEquipment(FALLBACK_EXERCISES, base.equipment, base.level);
    const bio = calculateBiometrics(base);
    const day = generateWeeklyPlan({ pool, profile: base, biometrics: bio, week: 1, swappedExercises: {} })[0];

    const steps = buildWorkoutSteps(day, {
      includeWarmup: true,
      includeCooldown: true,
      injuries: ["wrists"],
    });

    expect(steps[0].block).toBe("warmup");
    expect(steps[0].exercise.id).toBe("warmup-wrists");
    expect(steps[steps.length - 1].block).toBe("cooldown");
  });

  it("generates valid .ics calendar and round-trips sanitized JSON backup", () => {
    const initial = createInitialPersistedState();
    const ics = buildCalendarIcsContent(initial.profile);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=MO,TU,TH,FR");

    const json = exportStateAsJson({ ...initial, onboardingCompleted: true });
    const restored = parseImportedBackup(json);
    expect(restored?.onboardingCompleted).toBe(true);
    expect(restored?.profile.goal).toBe(initial.profile.goal);
    expect(parseImportedBackup("not-valid-json")).toBeNull();
  });
});
