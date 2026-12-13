import { toLocalIsoDate } from "./progressRules";
import type { HydrationSettings, HydrationSlot, HydrationState, UserProfile } from "./types";

export const HYDRATION_GOAL_PRESETS = [2000, 2500, 3000, 3500, 4000] as const;
export const HYDRATION_SERVING_PRESETS = [200, 250, 300, 350, 500] as const;

export function createDefaultHydrationState(): HydrationState {
  return {
    settings: {
      dailyGoalMl: 3000,
      servingMl: 300,
      startHour: 8,
      endHour: 22,
      notificationsEnabled: false,
      isCustomGoal: false,
    },
    completedSlotsByDate: {},
    extraMlByDate: {},
  };
}

export interface RecommendedWaterResult {
  dailyGoalMl: number;
  baseWeightMl: number;
  activityBonusMl: number;
  workoutBonusMl: number;
  goalHabitBonusMl: number;
}

export function calculateRecommendedWater(profile: UserProfile): RecommendedWaterResult {
  const weight = Math.max(35, Math.min(220, Number(profile.weight) || 70));
  const mlPerKg = profile.gender === "male" ? 35 : 32;
  const baseWeightMl = Math.round((weight * mlPerKg) / 100) * 100;

  const activityMap: Record<UserProfile["activity"], number> = {
    sedentary: 0,
    light: 150,
    active: 300,
    physical: 500,
  };
  const activityBonusMl = activityMap[profile.activity] ?? 0;

  const workoutBonusMl =
    profile.sessionMinutes >= 45
      ? 400
      : profile.sessionMinutes >= 35
        ? 300
        : profile.sessionMinutes >= 25
          ? 200
          : 100;

  const goalBonus =
    profile.goal === "weight_loss" ? 200 : profile.goal === "muscle" ? 150 : 0;
  const alcoholBonus =
    profile.alcohol === "frequent" ? 200 : profile.alcohol === "occasional" ? 100 : 0;
  const goalHabitBonusMl = goalBonus + alcoholBonus;

  const rawTotal = baseWeightMl + activityBonusMl + workoutBonusMl + goalHabitBonusMl;
  const dailyGoalMl = Math.max(1800, Math.min(5000, Math.round(rawTotal / 100) * 100));

  return {
    dailyGoalMl,
    baseWeightMl,
    activityBonusMl,
    workoutBonusMl,
    goalHabitBonusMl,
  };
}

export function formatMinutesAsClock(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatLiters(ml: number): string {
  const liters = ml / 1000;
  return Number.isInteger(liters) ? `${liters} L` : `${liters.toFixed(1)} L`;
}

export function buildHydrationSchedule(
  settings: HydrationSettings,
  completedSlotIds: string[],
  now: Date = new Date()
): HydrationSlot[] {
  const safeGoal = Math.max(1000, Math.min(6000, Math.round(settings.dailyGoalMl)));
  const safeServing = Math.max(150, Math.min(1000, Math.round(settings.servingMl)));
  const startMin = Math.max(5, Math.min(12, settings.startHour)) * 60;
  const endMin = Math.max(startMin / 60 + 4, Math.min(23, settings.endHour)) * 60;

  const slotCount = Math.max(2, Math.min(20, Math.ceil(safeGoal / safeServing)));
  const totalWindowMin = Math.max(60, endMin - startMin);
  const stepMin = slotCount > 1 ? totalWindowMin / (slotCount - 1) : 0;

  const currentMin = now.getHours() * 60 + now.getMinutes();
  const completedSet = new Set(completedSlotIds);

  let remainingGoal = safeGoal;

  return Array.from({ length: slotCount }, (_, idx) => {
    const id = `water-${idx + 1}`;
    const amountMl =
      idx === slotCount - 1 ? Math.max(100, remainingGoal) : Math.min(safeServing, remainingGoal);
    remainingGoal = Math.max(0, remainingGoal - amountMl);

    // Round scheduled time to clean 5-minute intervals
    const rawMin = startMin + stepMin * idx;
    const minuteOfDay = Math.min(23 * 60 + 55, Math.round(rawMin / 5) * 5);
    const completed = completedSet.has(id);
    const status: HydrationSlot["status"] = completed
      ? "completed"
      : minuteOfDay <= currentMin
        ? "due"
        : "upcoming";

    return {
      id,
      index: idx,
      minuteOfDay,
      timeLabel: formatMinutesAsClock(minuteOfDay),
      amountMl,
      completed,
      status,
    };
  });
}

export interface HydrationSummary {
  todayIso: string;
  slots: HydrationSlot[];
  consumedMl: number;
  remainingMl: number;
  dailyGoalMl: number;
  percent: number;
  completedCount: number;
  totalSlots: number;
  dueSlot: HydrationSlot | null;
  nextSlot: HydrationSlot | null;
}

export function getHydrationSummary(
  hydration: HydrationState,
  now: Date = new Date()
): HydrationSummary {
  const todayIso = toLocalIsoDate(now);
  const completedIds = hydration.completedSlotsByDate[todayIso] ?? [];
  const extraMl = hydration.extraMlByDate[todayIso] ?? 0;

  const slots = buildHydrationSchedule(hydration.settings, completedIds, now);
  const slotsConsumedMl = slots.reduce((sum, s) => sum + (s.completed ? s.amountMl : 0), 0);
  const consumedMl = slotsConsumedMl + extraMl;
  const dailyGoalMl = hydration.settings.dailyGoalMl;
  const remainingMl = Math.max(0, dailyGoalMl - consumedMl);
  const percent = Math.min(100, Math.round((consumedMl / Math.max(1, dailyGoalMl)) * 100));

  const dueSlot = slots.find((s) => s.status === "due") ?? null;
  const nextSlot = dueSlot ?? slots.find((s) => s.status === "upcoming") ?? null;

  return {
    todayIso,
    slots,
    consumedMl,
    remainingMl,
    dailyGoalMl,
    percent,
    completedCount: slots.filter((s) => s.completed).length,
    totalSlots: slots.length,
    dueSlot,
    nextSlot,
  };
}

export function toggleHydrationSlotForDate(
  hydration: HydrationState,
  slotId: string,
  now: Date = new Date()
): HydrationState {
  const todayIso = toLocalIsoDate(now);
  const current = hydration.completedSlotsByDate[todayIso] ?? [];
  const next = current.includes(slotId)
    ? current.filter((id) => id !== slotId)
    : [...current, slotId];

  return pruneOldHydrationDays({
    ...hydration,
    completedSlotsByDate: {
      ...hydration.completedSlotsByDate,
      [todayIso]: next,
    },
  });
}

export function markNextHydrationSlotDone(
  hydration: HydrationState,
  now: Date = new Date()
): { state: HydrationState; markedSlot: HydrationSlot | null } {
  const summary = getHydrationSummary(hydration, now);
  const target = summary.dueSlot ?? summary.nextSlot;
  if (!target) {
    const todayIso = summary.todayIso;
    const currentExtra = hydration.extraMlByDate[todayIso] ?? 0;
    return {
      markedSlot: null,
      state: pruneOldHydrationDays({
        ...hydration,
        extraMlByDate: {
          ...hydration.extraMlByDate,
          [todayIso]: currentExtra + hydration.settings.servingMl,
        },
      }),
    };
  }
  return {
    markedSlot: target,
    state: toggleHydrationSlotForDate(hydration, target.id, now),
  };
}

export function addExtraWaterForDate(
  hydration: HydrationState,
  deltaMl: number,
  now: Date = new Date()
): HydrationState {
  const todayIso = toLocalIsoDate(now);
  const current = hydration.extraMlByDate[todayIso] ?? 0;
  const next = Math.max(0, Math.min(6000, current + Math.round(deltaMl)));
  return pruneOldHydrationDays({
    ...hydration,
    extraMlByDate: {
      ...hydration.extraMlByDate,
      [todayIso]: next,
    },
  });
}

function pruneOldHydrationDays(hydration: HydrationState): HydrationState {
  const keepRecent = <T,>(record: Record<string, T>): Record<string, T> => {
    const keys = Object.keys(record).sort().slice(-14);
    return Object.fromEntries(keys.map((k) => [k, record[k]]));
  };
  return {
    ...hydration,
    completedSlotsByDate: keepRecent(hydration.completedSlotsByDate),
    extraMlByDate: keepRecent(hydration.extraMlByDate),
  };
}
