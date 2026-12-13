import { DAY_TEMPLATES, MUSCLE_FALLBACK_MAP } from "../data/constants";
import { getHomePropTip } from "./homeTips";
import { getInjuryWarning, isContraindicatedForInjuries } from "./injuryRules";
import { buildCooldownExercises, buildWarmupExercises } from "./mobilityRoutines";
import { clampIntensityOffset } from "./progressRules";
import { buildSearchableText } from "./textUtils";
import type {
  BiometricsResult,
  Exercise,
  ExerciseScheme,
  GoalType,
  InjuryType,
  LevelType,
  PlannedExercise,
  TrainingStyle,
  UserProfile,
  WorkoutDay,
  WorkoutStep,
} from "./types";

const TIME_BASED_PATTERN =
  /\b(plank|plancha|hold|wall-?sit|l-?sit|hollow|isometric|dead-?hang|climber|skipping|jumping|high knees|burpee)\b/;

export function isTimeBasedExercise(exercise: Exercise): boolean {
  if (exercise.category === "cardio") return true;
  const text = buildSearchableText(exercise.slug, exercise.name);
  return TIME_BASED_PATTERN.test(text);
}

export function getExerciseCountForDuration(sessionMinutes: number): number {
  if (sessionMinutes <= 15) return 3;
  if (sessionMinutes <= 25) return 4;
  if (sessionMinutes <= 35) return 5;
  return 6;
}

export function estimateRepWorkSeconds(reps: number): number {
  const safeReps = Math.max(1, Math.round(reps));
  return Math.max(10, Math.min(55, safeReps * 3));
}

function getGoalPrescription(
  goal: GoalType,
  level: LevelType,
  week: number,
  recommendedRest: number,
  intensityOffset: number
) {
  const offset = clampIntensityOffset(intensityOffset);
  const weekBoost = Math.max(0, week - 1);
  const levelSets = level === "beginner" ? 3 : level === "intermediate" ? 4 : 5;
  const levelReps = level === "beginner" ? 10 : level === "intermediate" ? 13 : 16;

  const repDelta = offset * 2;
  const durationDelta = offset * 5;
  const restDelta = offset < 0 ? Math.abs(offset) * 10 : -offset * 5;

  switch (goal) {
    case "weight_loss":
      return {
        sets: Math.max(3, levelSets),
        reps: Math.max(6, levelReps + 2 + weekBoost * 2 + repDelta),
        durationSeconds: Math.max(20, 35 + weekBoost * 5 + durationDelta),
        restSeconds: Math.max(15, recommendedRest - 10 + restDelta),
      };
    case "muscle":
      return {
        sets: Math.min(5, levelSets + 1),
        reps: Math.max(6, levelReps - 2 + weekBoost + repDelta),
        durationSeconds: Math.max(20, 30 + weekBoost * 5 + durationDelta),
        restSeconds: Math.max(25, recommendedRest + 15 + restDelta),
      };
    case "mobility":
      return {
        sets: Math.max(2, levelSets - 1),
        reps: Math.max(6, levelReps - 2 + weekBoost + repDelta),
        durationSeconds: Math.max(20, 30 + weekBoost * 5 + durationDelta),
        restSeconds: Math.max(20, recommendedRest + 5 + restDelta),
      };
    case "toning":
    default:
      return {
        sets: levelSets,
        reps: Math.max(6, levelReps + weekBoost * 2 + repDelta),
        durationSeconds: Math.max(20, 30 + weekBoost * 5 + durationDelta),
        restSeconds: Math.max(20, recommendedRest + restDelta),
      };
  }
}

function buildLadderPrescription(
  level: LevelType,
  goal: GoalType,
  week: number,
  recommendedRest: number,
  intensityOffset: number
): { rungs: number[]; rounds: number; rungRestSeconds: number } {
  const offset = clampIntensityOffset(intensityOffset);
  const clampedWeek = Math.min(4, Math.max(1, week));
  const baseStart = level === "beginner" ? 2 : level === "intermediate" ? 3 : 4;
  const start = Math.max(1, (clampedWeek >= 3 ? baseStart + 1 : baseStart) + (offset > 0 ? 1 : offset < 0 ? -1 : 0));
  const rungCount = clampedWeek % 2 === 0 || offset >= 2 ? 4 : 3;

  const rungs = Array.from({ length: rungCount }, (_, idx) => start + idx);
  const rounds =
    goal === "mobility"
      ? 2
      : level === "advanced"
        ? 3
        : level === "intermediate" && goal === "muscle"
          ? 3
          : 2;

  const rungRestSeconds = recommendedRest >= 45 || offset < 0 ? 20 : 15;

  return { rungs, rounds, rungRestSeconds };
}

function shouldUseLadder(
  style: TrainingStyle,
  isTimeBased: boolean,
  repSlotIndex: number
): ExerciseScheme {
  if (isTimeBased || style === "classic") return "straight";
  if (style === "ladder") return "ladder";
  return repSlotIndex === 0 ? "ladder" : "straight";
}

function getTargetMusclesForGoal(baseMuscles: string[], goal: GoalType, count: number): string[] {
  const muscles = [...baseMuscles];
  if (goal === "weight_loss" && !muscles.slice(0, count).includes("cardio")) {
    muscles[Math.min(count - 1, muscles.length - 1)] = "cardio";
  } else if (goal === "mobility" && !muscles.slice(0, count).includes("spine")) {
    muscles[Math.min(count - 1, muscles.length - 1)] = "spine";
  }
  return muscles.slice(0, count);
}

function pickBestCandidate(
  pool: Exercise[],
  targetMuscle: string,
  usedIds: Set<string>,
  seed: number,
  injuries: UserProfile["injuries"]
): Exercise | null {
  const safePool = pool.filter((ex) => !isContraindicatedForInjuries(ex, injuries));
  const candidatePools = safePool.length > 0 ? [safePool, pool] : [pool];

  for (const activePool of candidatePools) {
    const directMatches = activePool.filter(
      (ex) => ex.muscle === targetMuscle && !usedIds.has(String(ex.id))
    );
    if (directMatches.length > 0) {
      return directMatches[seed % directMatches.length];
    }

    const fallbackMuscles = MUSCLE_FALLBACK_MAP[targetMuscle] ?? [];
    for (const fallbackMuscle of fallbackMuscles) {
      const fallbackMatches = activePool.filter(
        (ex) => ex.muscle === fallbackMuscle && !usedIds.has(String(ex.id))
      );
      if (fallbackMatches.length > 0) {
        return fallbackMatches[seed % fallbackMatches.length];
      }
    }

    const remaining = activePool.filter((ex) => !usedIds.has(String(ex.id)));
    if (remaining.length > 0) {
      return remaining[seed % remaining.length];
    }
  }

  return null;
}

export interface GenerateWeeklyPlanParams {
  pool: Exercise[];
  profile: UserProfile;
  biometrics: BiometricsResult;
  week: number;
  swappedExercises: Record<string, string>;
  intensityOffset?: number;
}

export function generateWeeklyPlan({
  pool,
  profile,
  biometrics,
  week,
  swappedExercises,
  intensityOffset = 0,
}: GenerateWeeklyPlanParams): WorkoutDay[] {
  const daysCount = Math.min(6, Math.max(3, Number(profile.daysPerWeek) || 4));
  const exerciseCount = getExerciseCountForDuration(profile.sessionMinutes);
  const prescription = getGoalPrescription(
    profile.goal,
    profile.level,
    week,
    biometrics.recommendedRest,
    intensityOffset
  );
  const ladderConfig = buildLadderPrescription(
    profile.level,
    profile.goal,
    week,
    biometrics.recommendedRest,
    intensityOffset
  );

  return Array.from({ length: daysCount }, (_, dayIdx) => {
    const template = DAY_TEMPLATES[dayIdx % DAY_TEMPLATES.length];
    const targetMuscles = getTargetMusclesForGoal(template.muscles, profile.goal, exerciseCount);

    const chosenExercises: Exercise[] = [];
    const usedIds = new Set<string>();

    targetMuscles.forEach((muscle, slotIdx) => {
      const swapKey = `${week}-${dayIdx}-${slotIdx}`;
      const swappedId = swappedExercises[swapKey];

      if (swappedId) {
        const swapped = pool.find(
          (item) => String(item.id) === String(swappedId) && !usedIds.has(String(item.id))
        );
        if (swapped) {
          usedIds.add(String(swapped.id));
          chosenExercises.push(swapped);
          return;
        }
      }

      const seed = dayIdx * 3 + week * 5 + slotIdx;
      const chosen = pickBestCandidate(pool, muscle, usedIds, seed, profile.injuries);
      if (chosen) {
        usedIds.add(String(chosen.id));
        chosenExercises.push(chosen);
      }
    });

    let repSlotCounter = 0;

    const exercises: PlannedExercise[] = chosenExercises.map((ex, idx) => {
      const isTimeBased = isTimeBasedExercise(ex);
      const scheme = shouldUseLadder(profile.trainingStyle, isTimeBased, repSlotCounter);
      if (!isTimeBased) {
        repSlotCounter++;
      }

      if (scheme === "ladder") {
        const totalSteps = ladderConfig.rungs.length * ladderConfig.rounds;
        return {
          ...ex,
          scheme: "ladder",
          sets: totalSteps,
          ladderRungs: ladderConfig.rungs,
          ladderRounds: ladderConfig.rounds,
          rungRestSeconds: ladderConfig.rungRestSeconds,
          isTimeBased: false,
          repsLabel: `Escalera ${ladderConfig.rungs.join("→")} (${ladderConfig.rounds} rondas)`,
          restSeconds: prescription.restSeconds,
          injuryWarning: getInjuryWarning(ex, profile.injuries),
          homePropTip: getHomePropTip(ex, profile.equipment),
        };
      }

      const sets =
        idx === 0 && profile.level !== "beginner" && profile.goal !== "mobility"
          ? Math.min(5, prescription.sets + 1)
          : prescription.sets;

      return {
        ...ex,
        scheme: "straight",
        sets,
        isTimeBased,
        durationSeconds: isTimeBased ? prescription.durationSeconds : undefined,
        targetReps: isTimeBased ? undefined : prescription.reps,
        repsLabel: isTimeBased ? `${prescription.durationSeconds} seg` : `${prescription.reps} reps`,
        restSeconds: prescription.restSeconds,
        injuryWarning: getInjuryWarning(ex, profile.injuries),
        homePropTip: getHomePropTip(ex, profile.equipment),
      };
    });

    const totalWorkSeconds = exercises.reduce((acc, ex) => {
      if (ex.scheme === "ladder" && ex.ladderRungs && ex.ladderRounds) {
        const roundWork = ex.ladderRungs.reduce((sum, reps) => sum + estimateRepWorkSeconds(reps), 0);
        const roundRungRests = Math.max(0, ex.ladderRungs.length - 1) * (ex.rungRestSeconds ?? 15);
        return acc + ex.ladderRounds * (roundWork + roundRungRests + ex.restSeconds);
      }
      const perSetWork = ex.isTimeBased
        ? (ex.durationSeconds ?? 35)
        : estimateRepWorkSeconds(ex.targetReps ?? 12);
      return acc + ex.sets * (perSetWork + ex.restSeconds);
    }, 0);
    const estimatedMinutes = Math.max(10, Math.round(totalWorkSeconds / 60));

    return {
      dayNumber: dayIdx + 1,
      title: template.title,
      focus: template.focus,
      duration: profile.sessionMinutes,
      estimatedMinutes,
      exercises,
    };
  });
}

export interface BuildWorkoutStepsOptions {
  includeWarmup?: boolean;
  includeCooldown?: boolean;
  injuries?: InjuryType[];
}

export function buildWorkoutSteps(
  day: WorkoutDay | undefined,
  options?: BuildWorkoutStepsOptions
): WorkoutStep[] {
  if (!day || day.exercises.length === 0) return [];

  const steps: WorkoutStep[] = [];
  const warmupItems = options?.includeWarmup
    ? buildWarmupExercises(day.exercises, options.injuries ?? [])
    : [];
  const cooldownItems = options?.includeCooldown
    ? buildCooldownExercises(day.exercises)
    : [];

  warmupItems.forEach((ex, idx) => {
    steps.push({
      id: `warmup-${ex.id}`,
      block: "warmup",
      exerciseIdx: idx,
      exercise: ex,
      stepInExercise: 1,
      totalStepsInExercise: 1,
      roundNumber: 1,
      totalRounds: 1,
      targetLabel: ex.repsLabel,
      workSeconds: ex.durationSeconds ?? 40,
      restAfterSeconds: idx === warmupItems.length - 1 ? 12 : 8,
      restKind: "exercise",
      needsTransitionPrep: idx === 0,
    });
  });

  day.exercises.forEach((ex, exerciseIdx) => {
    const isLastMainExercise = exerciseIdx === day.exercises.length - 1;
    const hasCooldownAfter = cooldownItems.length > 0;

    if (ex.scheme === "ladder" && ex.ladderRungs && ex.ladderRungs.length > 0) {
      const rounds = ex.ladderRounds ?? 2;
      const rungs = ex.ladderRungs;
      const totalStepsInExercise = rounds * rungs.length;
      let stepInExercise = 0;

      for (let roundIdx = 0; roundIdx < rounds; roundIdx++) {
        rungs.forEach((reps, rungIndex) => {
          stepInExercise++;
          const isLastRungInRound = rungIndex === rungs.length - 1;
          const isLastRound = roundIdx === rounds - 1;
          const isVeryLastStep =
            isLastMainExercise && isLastRound && isLastRungInRound && !hasCooldownAfter;

          let restAfterSeconds = 0;
          let restKind: WorkoutStep["restKind"] = "none";

          if (!isVeryLastStep) {
            if (!isLastRungInRound) {
              restAfterSeconds = ex.rungRestSeconds ?? 15;
              restKind = "rung";
            } else if (!isLastRound) {
              restAfterSeconds = ex.restSeconds;
              restKind = "set";
            } else {
              restAfterSeconds = hasCooldownAfter && isLastMainExercise ? 15 : ex.restSeconds;
              restKind = "exercise";
            }
          }

          steps.push({
            id: `${ex.id}-r${roundIdx + 1}-g${rungIndex + 1}`,
            block: "main",
            exerciseIdx,
            exercise: ex,
            stepInExercise,
            totalStepsInExercise,
            roundNumber: roundIdx + 1,
            totalRounds: rounds,
            rungIndex,
            targetReps: reps,
            targetLabel: `${reps} reps`,
            workSeconds: estimateRepWorkSeconds(reps),
            restAfterSeconds,
            restKind,
            needsTransitionPrep: stepInExercise === 1,
          });
        });
      }
      return;
    }

    for (let setIdx = 0; setIdx < ex.sets; setIdx++) {
      const isLastSet = setIdx === ex.sets - 1;
      const isVeryLastStep = isLastMainExercise && isLastSet && !hasCooldownAfter;
      const workSeconds = ex.isTimeBased
        ? (ex.durationSeconds ?? 30)
        : estimateRepWorkSeconds(ex.targetReps ?? 12);

      steps.push({
        id: `${ex.id}-s${setIdx + 1}`,
        block: "main",
        exerciseIdx,
        exercise: ex,
        stepInExercise: setIdx + 1,
        totalStepsInExercise: ex.sets,
        roundNumber: setIdx + 1,
        totalRounds: ex.sets,
        targetReps: ex.targetReps,
        targetLabel: ex.repsLabel,
        workSeconds,
        restAfterSeconds: isVeryLastStep
          ? 0
          : isLastSet && isLastMainExercise && hasCooldownAfter
            ? 15
            : ex.restSeconds,
        restKind: isVeryLastStep ? "none" : isLastSet ? "exercise" : "set",
        needsTransitionPrep: setIdx === 0,
      });
    }
  });

  cooldownItems.forEach((ex, idx) => {
    const isLastCooldown = idx === cooldownItems.length - 1;
    steps.push({
      id: `cooldown-${ex.id}`,
      block: "cooldown",
      exerciseIdx: idx,
      exercise: ex,
      stepInExercise: 1,
      totalStepsInExercise: 1,
      roundNumber: 1,
      totalRounds: 1,
      targetLabel: ex.repsLabel,
      workSeconds: ex.durationSeconds ?? 40,
      restAfterSeconds: isLastCooldown ? 0 : 8,
      restKind: isLastCooldown ? "none" : "exercise",
      needsTransitionPrep: idx === 0,
    });
  });

  return steps;
}

export function findSwapCandidates(
  pool: Exercise[],
  targetMuscle: string,
  excludedIds: string[],
  injuries: UserProfile["injuries"]
): Exercise[] {
  const excludedSet = new Set(excludedIds.map(String));
  const available = pool.filter((ex) => !excludedSet.has(String(ex.id)));

  const safeSameMuscle = available.filter(
    (ex) => ex.muscle === targetMuscle && !isContraindicatedForInjuries(ex, injuries)
  );
  if (safeSameMuscle.length > 0) return safeSameMuscle;

  const sameMuscle = available.filter((ex) => ex.muscle === targetMuscle);
  if (sameMuscle.length > 0) return sameMuscle;

  const fallbackMuscles = MUSCLE_FALLBACK_MAP[targetMuscle] ?? [];
  const related = available.filter(
    (ex) => fallbackMuscles.includes(ex.muscle) && !isContraindicatedForInjuries(ex, injuries)
  );
  if (related.length > 0) return related;

  return available;
}
