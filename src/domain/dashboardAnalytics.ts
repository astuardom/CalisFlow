import { formatLiters, type HydrationSummary } from "./hydration";
import type {
  BiometricsResult,
  UserProfile,
  WorkoutDay,
  WorkoutProgress,
} from "./types";

export interface MuscleBalanceItem {
  key: string;
  label: string;
  sets: number;
  percent: number;
}

export interface ProgramProgressStats {
  completedCount: number;
  totalProgramSessions: number;
  percent: number;
}

export interface CoachInsight {
  id: string;
  tone: "water" | "recovery" | "caution" | "success" | "info";
  title: string;
  detail: string;
}

const MUSCLE_GROUPS: Array<{ key: string; label: string; muscles: string[] }> = [
  { key: "push", label: "Empuje (pecho, hombros, tríceps)", muscles: ["pectorals", "delts", "triceps"] },
  { key: "pull", label: "Espalda y brazos", muscles: ["lats", "upper-back", "biceps", "traps", "forearms"] },
  { key: "legs", label: "Piernas y glúteos", muscles: ["quads", "glutes", "hamstrings", "calves", "adductors", "abductors"] },
  { key: "core", label: "Core y postura lumbar", muscles: ["abs", "spine", "serratus-anterior"] },
  { key: "cardio", label: "Cardio y resistencia", muscles: ["cardio"] },
];

export function calculateProteinTargetGrams(profile: UserProfile): number {
  const weight = Math.max(35, Math.min(220, Number(profile.weight) || 70));
  const factorByGoal: Record<UserProfile["goal"], number> = {
    muscle: 1.8,
    weight_loss: 1.7,
    toning: 1.5,
    mobility: 1.3,
  };
  const grams = Math.round(weight * (factorByGoal[profile.goal] ?? 1.5));
  return Math.max(55, Math.min(240, grams));
}

export function calculateProgramProgress(
  daysPerWeek: number,
  completedSessions: string[]
): ProgramProgressStats {
  const safeDays = Math.max(3, Math.min(6, Number(daysPerWeek) || 4));
  const totalProgramSessions = safeDays * 4;
  const completedCount = completedSessions.length;
  const percent = Math.min(
    100,
    Math.round((completedCount / Math.max(1, totalProgramSessions)) * 100)
  );
  return { completedCount, totalProgramSessions, percent };
}

export function calculateWeeklyMuscleBalance(weeklyPlan: WorkoutDay[]): MuscleBalanceItem[] {
  const counts = new Map<string, number>();
  for (const group of MUSCLE_GROUPS) {
    counts.set(group.key, 0);
  }

  for (const day of weeklyPlan) {
    for (const ex of day.exercises) {
      const matched = MUSCLE_GROUPS.find((g) => g.muscles.includes(ex.muscle));
      if (matched) {
        const contribution = ex.scheme === "ladder" ? (ex.ladderRounds ?? 2) * 2 : ex.sets;
        counts.set(matched.key, (counts.get(matched.key) ?? 0) + contribution);
      }
    }
  }

  const maxSets = Math.max(1, ...Array.from(counts.values()));

  return MUSCLE_GROUPS.map((group) => {
    const sets = counts.get(group.key) ?? 0;
    return {
      key: group.key,
      label: group.label,
      sets,
      percent: Math.round((sets / maxSets) * 100),
    };
  });
}

export function generateCoachInsights(params: {
  profile: UserProfile;
  biometrics: BiometricsResult;
  progress: WorkoutProgress;
  hydrationSummary: HydrationSummary;
  activeDayCompleted: boolean;
}): CoachInsight[] {
  const { profile, biometrics, progress, hydrationSummary, activeDayCompleted } = params;
  const insights: CoachInsight[] = [];

  // 1. Hydration insight
  if (hydrationSummary.remainingMl === 0) {
    insights.push({
      id: "hydration-done",
      tone: "success",
      title: "Hidratación diaria cumplida",
      detail: `Alcanzaste los ${formatLiters(hydrationSummary.dailyGoalMl)} de hoy. Excelente soporte para tu recuperación muscular.`,
    });
  } else if (hydrationSummary.dueSlot) {
    insights.push({
      id: "hydration-due",
      tone: "water",
      title: `Toma pendiente de ${hydrationSummary.dueSlot.amountMl} cc`,
      detail: `Te corresponde la toma de las ${hydrationSummary.dueSlot.timeLabel}. Te faltan ${formatLiters(hydrationSummary.remainingMl)} hoy.`,
    });
  } else if (hydrationSummary.nextSlot) {
    insights.push({
      id: "hydration-next",
      tone: "water",
      title: `Próxima toma a las ${hydrationSummary.nextSlot.timeLabel}`,
      detail: `Llevas ${hydrationSummary.percent}% de tu meta (${formatLiters(hydrationSummary.dailyGoalMl)}).`,
    });
  }

  // 2. Recovery insight
  if (biometrics.recovery < 68) {
    insights.push({
      id: "recovery-low",
      tone: "caution",
      title: `Recuperación ajustada (${biometrics.recovery}%)`,
      detail: `Calibramos tus descansos a ${biometrics.recommendedRest}s. Prioriza técnica limpia y no saltes el calentamiento.`,
    });
  } else {
    insights.push({
      id: "recovery-good",
      tone: "recovery",
      title: `Buena capacidad de recuperación (${biometrics.recovery}%)`,
      detail: `Tus descansos están optimizados a ${biometrics.recommendedRest}s para mantener ritmo alto.`,
    });
  }

  // 3. RPE / Streak insight
  if (progress.intensityOffset !== 0) {
    insights.push({
      id: "rpe-active",
      tone: "info",
      title: `Intensidad calibrada (${progress.intensityOffset > 0 ? "+" : ""}${progress.intensityOffset})`,
      detail:
        progress.intensityOffset > 0
          ? "Subimos repeticiones y peldaños según tu último feedback RPE."
          : "Suavizamos la carga y ampliamos descanso según tu último feedback RPE.",
    });
  } else if (progress.streak >= 3) {
    insights.push({
      id: "streak-hot",
      tone: "success",
      title: `Racha activa de ${progress.streak} días`,
      detail: activeDayCompleted
        ? "Ya cumpliste hoy. Mantén hidratación y descanso para seguir sumando."
        : "Completa la sesión de hoy para extender tu racha consecutiva.",
    });
  }

  // 4. Injury protection insight
  if (!profile.injuries.includes("none") && profile.injuries.length > 0) {
    insights.push({
      id: "injury-guard",
      tone: "caution",
      title: "Protección articular activa",
      detail:
        "Filtramos ejercicios de alto impacto contraindicados y priorizamos movilidad específica en tu calentamiento.",
    });
  }

  return insights.slice(0, 4);
}
