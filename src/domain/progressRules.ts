import type { RpeFeedback, SessionHistoryItem, WeightEntry, WorkoutProgress } from "./types";

export const MIN_INTENSITY_OFFSET = -2;
export const MAX_INTENSITY_OFFSET = 3;

export function toLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIsoDayUtc(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Date.UTC(year, month, day);
}

export function calculateStreakFromDates(dates: string[], referenceDate: Date = new Date()): number {
  const uniqueDays = Array.from(
    new Set(
      dates
        .map(parseIsoDayUtc)
        .filter((ts): ts is number => ts !== null)
    )
  ).sort((a, b) => b - a);

  if (uniqueDays.length === 0) return 0;

  const todayUtc = parseIsoDayUtc(toLocalIsoDate(referenceDate));
  if (todayUtc === null) return 0;

  const oneDayMs = 86_400_000;
  const diffFromToday = Math.round((todayUtc - uniqueDays[0]) / oneDayMs);
  if (diffFromToday > 1) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const gapDays = Math.round((uniqueDays[i - 1] - uniqueDays[i]) / oneDayMs);
    if (gapDays === 1) {
      streak++;
    } else if (gapDays > 1) {
      break;
    }
  }
  return streak;
}

export function clampIntensityOffset(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(MIN_INTENSITY_OFFSET, Math.min(MAX_INTENSITY_OFFSET, Math.round(value)));
}

export function recordCompletedSession(
  progress: WorkoutProgress,
  sessionKey: string,
  meta?: { dayTitle?: string; durationSeconds?: number; totalBlocks?: number },
  now: Date = new Date()
): { progress: WorkoutProgress; historyId: string } {
  const todayIso = toLocalIsoDate(now);
  const completedSessions = progress.completedSessions.includes(sessionKey)
    ? progress.completedSessions
    : [...progress.completedSessions, sessionKey];

  const sessionDates = progress.sessionDates.includes(todayIso)
    ? progress.sessionDates
    : [...progress.sessionDates, todayIso];

  const streak = calculateStreakFromDates(sessionDates, now);
  const bestStreak = Math.max(progress.bestStreak ?? 0, streak);
  const durationSeconds = Math.max(60, Math.round(meta?.durationSeconds ?? 600));
  const addedMinutes = Math.max(1, Math.round(durationSeconds / 60));

  const historyId = `${sessionKey}-${now.getTime()}`;
  const entry: SessionHistoryItem = {
    id: historyId,
    date: todayIso,
    sessionKey,
    dayTitle: meta?.dayTitle ?? sessionKey,
    durationSeconds,
    totalBlocks: meta?.totalBlocks ?? 0,
  };

  return {
    historyId,
    progress: {
      ...progress,
      completedSessions,
      sessionDates,
      streak,
      bestStreak,
      totalMinutesTrained: (progress.totalMinutesTrained ?? 0) + addedMinutes,
      history: [entry, ...(progress.history ?? [])].slice(0, 60),
    },
  };
}

export function applySessionRpeFeedback(
  progress: WorkoutProgress,
  historyId: string,
  rpe: RpeFeedback
): WorkoutProgress {
  const delta = rpe === "easy" ? 1 : rpe === "hard" ? -1 : 0;
  const nextOffset = clampIntensityOffset((progress.intensityOffset ?? 0) + delta);
  const history = (progress.history ?? []).map((item) =>
    item.id === historyId ? { ...item, rpe } : item
  );

  return {
    ...progress,
    intensityOffset: nextOffset,
    history,
  };
}

export function logWeightEntry(
  weightLog: WeightEntry[],
  weightKg: number,
  now: Date = new Date()
): WeightEntry[] {
  const date = toLocalIsoDate(now);
  const rounded = Number(weightKg.toFixed(1));
  const filtered = weightLog.filter((item) => item.date !== date);
  return [...filtered, { date, weight: rounded }]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);
}
