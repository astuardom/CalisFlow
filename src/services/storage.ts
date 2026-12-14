import { BIOMETRIC_LIMITS } from "../data/constants";
import { clampNumber, sanitizeBiometricValue } from "../domain/biometrics";
import { createDefaultHydrationState } from "../domain/hydration";
import { createDefaultProfile } from "../domain/profileRules";
import { calculateStreakFromDates, clampIntensityOffset } from "../domain/progressRules";
import { ALL_SKILL_NODE_IDS } from "../domain/skillTrees";
import type {
  ActivityType,
  AlcoholType,
  EquipmentType,
  GenderType,
  GoalType,
  HydrationState,
  InjuryType,
  LevelType,
  PersistedStateV4,
  RpeFeedback,
  SessionHistoryItem,
  SleepType,
  SmokingType,
  TrainingStyle,
  UserProfile,
  WeightEntry,
  WorkoutProgress,
} from "../domain/types";

export const STORAGE_KEY_V4 = "calisflow_state_v4";
export const LEGACY_STORAGE_KEY_V3 = "calisflow_profile_v3";
const WATER_NOTIFIED_KEY = "calisflow_water_notified_v1";

const MAX_COMPLETED_SESSIONS = 200;
const MAX_SESSION_DATES = 365;
const MAX_SWAPPED_EXERCISES = 200;
const MAX_HYDRATION_DAYS = 14;
const MAX_HYDRATION_SLOTS_PER_DAY = 24;

const ALLOWED_GOALS: GoalType[] = ["weight_loss", "muscle", "toning", "mobility"];
const ALLOWED_LEVELS: LevelType[] = ["beginner", "intermediate", "advanced"];
const ALLOWED_TRAINING_STYLES: TrainingStyle[] = ["hybrid", "classic", "ladder"];
const ALLOWED_GENDERS: GenderType[] = ["male", "female"];
const ALLOWED_ACTIVITIES: ActivityType[] = ["sedentary", "light", "active", "physical"];
const ALLOWED_SLEEP: SleepType[] = ["under_6", "6_7", "over_7"];
const ALLOWED_SMOKING: SmokingType[] = ["no", "occasional", "daily"];
const ALLOWED_ALCOHOL: AlcoholType[] = ["never", "occasional", "frequent"];
const ALLOWED_INJURIES: InjuryType[] = ["none", "wrists", "shoulders", "lower_back", "knees"];
const ALLOWED_RPE: RpeFeedback[] = ["easy", "ideal", "hard"];
const ALLOWED_EQUIPMENT: EquipmentType[] = [
  "floor",
  "chair",
  "wall",
  "towel_backpack",
  "table",
  "pullup_bar",
  "dip_bars",
  "bands",
];

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function sanitizeArray<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T[]
): T[] {
  if (!Array.isArray(value)) return fallback;
  const filtered = Array.from(
    new Set(
      value.filter(
        (item): item is T => typeof item === "string" && (allowed as readonly string[]).includes(item)
      )
    )
  );
  return filtered.length > 0 ? filtered : fallback;
}

export function sanitizeProfile(raw: unknown): UserProfile {
  const defaults = createDefaultProfile();
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const injuries = sanitizeArray(data.injuries, ALLOWED_INJURIES, defaults.injuries);
  const normalizedInjuries: InjuryType[] =
    injuries.length > 1 && injuries.includes("none")
      ? injuries.filter((item) => item !== "none")
      : injuries;

  const equipment = sanitizeArray(data.equipment, ALLOWED_EQUIPMENT, defaults.equipment);
  const normalizedEquipment: EquipmentType[] =
    equipment.length > 1 && equipment.includes("floor")
      ? equipment.filter((item) => item !== "floor")
      : equipment;

  const rawSession = Number(data.sessionMinutes);
  const sessionMinutes = (BIOMETRIC_LIMITS.sessionMinutes.allowed as readonly number[]).includes(
    rawSession
  )
    ? rawSession
    : defaults.sessionMinutes;

  const rawDisplayName =
    typeof data.displayName === "string" ? data.displayName.trim().slice(0, 40) : "";

  return {
    displayName: rawDisplayName || undefined,
    goal: pickEnum(data.goal, ALLOWED_GOALS, defaults.goal),
    level: pickEnum(data.level, ALLOWED_LEVELS, defaults.level),
    gender: pickEnum(data.gender, ALLOWED_GENDERS, defaults.gender),
    age: sanitizeBiometricValue("age", data.age),
    height: sanitizeBiometricValue("height", data.height),
    weight: sanitizeBiometricValue("weight", data.weight),
    targetWeight: sanitizeBiometricValue("targetWeight", data.targetWeight),
    activity: pickEnum(data.activity, ALLOWED_ACTIVITIES, defaults.activity),
    sleep: pickEnum(data.sleep, ALLOWED_SLEEP, defaults.sleep),
    smoking: pickEnum(data.smoking, ALLOWED_SMOKING, defaults.smoking),
    alcohol: pickEnum(data.alcohol, ALLOWED_ALCOHOL, defaults.alcohol),
    injuries: normalizedInjuries,
    daysPerWeek: clampNumber(
      data.daysPerWeek,
      BIOMETRIC_LIMITS.daysPerWeek.min,
      BIOMETRIC_LIMITS.daysPerWeek.max,
      defaults.daysPerWeek
    ),
    sessionMinutes,
    equipment: normalizedEquipment,
    trainingStyle: pickEnum(data.trainingStyle, ALLOWED_TRAINING_STYLES, defaults.trainingStyle),
    autoFlow: typeof data.autoFlow === "boolean" ? data.autoFlow : defaults.autoFlow,
    voiceEnabled:
      typeof data.voiceEnabled === "boolean" ? data.voiceEnabled : defaults.voiceEnabled,
    includeWarmup:
      typeof data.includeWarmup === "boolean" ? data.includeWarmup : defaults.includeWarmup,
    includeCooldown:
      typeof data.includeCooldown === "boolean" ? data.includeCooldown : defaults.includeCooldown,
  };
}

function sanitizeWeightLog(raw: unknown): WeightEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => {
      const date = typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : "";
      const weight = Number(item.weight);
      if (!date || !Number.isFinite(weight) || weight < 35 || weight > 220) return null;
      return { date, weight: Number(weight.toFixed(1)) };
    })
    .filter((entry): entry is WeightEntry => entry !== null)
    .slice(-30);
}

function sanitizeHistory(raw: unknown): SessionHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item): SessionHistoryItem | null => {
      const id = typeof item.id === "string" && item.id.length <= 64 ? item.id : "";
      const date = typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : "";
      const sessionKey = typeof item.sessionKey === "string" ? item.sessionKey.slice(0, 32) : "";
      const dayTitle = typeof item.dayTitle === "string" ? item.dayTitle.slice(0, 80) : sessionKey;
      const durationSeconds = Number(item.durationSeconds);
      const totalBlocks = Number(item.totalBlocks);
      if (!id || !date || !sessionKey) return null;
      const rpe =
        typeof item.rpe === "string" && (ALLOWED_RPE as readonly string[]).includes(item.rpe)
          ? (item.rpe as RpeFeedback)
          : undefined;
      return {
        id,
        date,
        sessionKey,
        dayTitle,
        durationSeconds: Number.isFinite(durationSeconds) && durationSeconds > 0 ? Math.round(durationSeconds) : 600,
        totalBlocks: Number.isFinite(totalBlocks) && totalBlocks >= 0 ? Math.round(totalBlocks) : 0,
        rpe,
      };
    })
    .filter((entry): entry is SessionHistoryItem => entry !== null)
    .slice(0, 60);
}

export function sanitizeProgress(raw: unknown, referenceDate: Date = new Date()): WorkoutProgress {
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const completedSessions = Array.isArray(data.completedSessions)
    ? Array.from(
        new Set(
          data.completedSessions.filter(
            (item): item is string => typeof item === "string" && item.length <= 32
          )
        )
      ).slice(-MAX_COMPLETED_SESSIONS)
    : [];

  const sessionDates = Array.isArray(data.sessionDates)
    ? Array.from(
        new Set(
          data.sessionDates.filter(
            (item): item is string => typeof item === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item)
          )
        )
      )
        .sort()
        .slice(-MAX_SESSION_DATES)
    : [];

  const streak =
    sessionDates.length > 0
      ? calculateStreakFromDates(sessionDates, referenceDate)
      : typeof data.streak === "number" && Number.isFinite(data.streak) && data.streak >= 0
        ? Math.floor(data.streak)
        : 0;

  const bestStreak = Math.max(
    streak,
    typeof data.bestStreak === "number" && Number.isFinite(data.bestStreak) && data.bestStreak >= 0
      ? Math.floor(data.bestStreak)
      : 0
  );

  const totalMinutesTrained =
    typeof data.totalMinutesTrained === "number" &&
    Number.isFinite(data.totalMinutesTrained) &&
    data.totalMinutesTrained >= 0
      ? Math.round(data.totalMinutesTrained)
      : 0;

  const unlockedSkillIds = Array.isArray(data.unlockedSkillIds)
    ? Array.from(
        new Set(
          data.unlockedSkillIds.filter(
            (id): id is string => typeof id === "string" && ALL_SKILL_NODE_IDS.has(id)
          )
        )
      )
    : [];

  return {
    completedSessions,
    sessionDates,
    streak,
    bestStreak,
    intensityOffset: clampIntensityOffset(Number(data.intensityOffset ?? 0)),
    totalMinutesTrained,
    weightLog: sanitizeWeightLog(data.weightLog),
    history: sanitizeHistory(data.history),
    unlockedSkillIds,
  };
}

function sanitizeSwaps(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(
      ([key, val]) =>
        /^\d+-\d+-\d+$/.test(key) && (typeof val === "string" || typeof val === "number")
    )
    .slice(0, MAX_SWAPPED_EXERCISES);
  return Object.fromEntries(entries.map(([key, val]) => [key, String(val).slice(0, 64)]));
}

function sanitizeHydration(raw: unknown): HydrationState {
  const defaults = createDefaultHydrationState();
  if (!raw || typeof raw !== "object") return defaults;
  const data = raw as Record<string, unknown>;
  const rawSettings =
    data.settings && typeof data.settings === "object"
      ? (data.settings as Record<string, unknown>)
      : {};

  const startHour = clampNumber(rawSettings.startHour, 5, 12, defaults.settings.startHour);
  const endHour = clampNumber(
    rawSettings.endHour,
    Math.min(23, startHour + 4),
    23,
    defaults.settings.endHour
  );

  const completedSlotsByDate: Record<string, string[]> = {};
  if (data.completedSlotsByDate && typeof data.completedSlotsByDate === "object") {
    const validEntries = Object.entries(data.completedSlotsByDate as Record<string, unknown>)
      .filter(([dateKey, val]) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && Array.isArray(val))
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-MAX_HYDRATION_DAYS);

    for (const [dateKey, val] of validEntries) {
      completedSlotsByDate[dateKey] = Array.from(
        new Set(
          (val as unknown[]).filter(
            (item): item is string => typeof item === "string" && item.length <= 24
          )
        )
      ).slice(0, MAX_HYDRATION_SLOTS_PER_DAY);
    }
  }

  const extraMlByDate: Record<string, number> = {};
  if (data.extraMlByDate && typeof data.extraMlByDate === "object") {
    const validEntries = Object.entries(data.extraMlByDate as Record<string, unknown>)
      .filter(([dateKey, val]) => {
        const amount = Number(val);
        return /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && Number.isFinite(amount) && amount >= 0;
      })
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-MAX_HYDRATION_DAYS);

    for (const [dateKey, val] of validEntries) {
      extraMlByDate[dateKey] = Math.min(6000, Math.round(Number(val)));
    }
  }

  return {
    settings: {
      dailyGoalMl: clampNumber(rawSettings.dailyGoalMl, 1000, 6000, defaults.settings.dailyGoalMl),
      servingMl: clampNumber(rawSettings.servingMl, 150, 1000, defaults.settings.servingMl),
      startHour,
      endHour,
      notificationsEnabled:
        typeof rawSettings.notificationsEnabled === "boolean"
          ? rawSettings.notificationsEnabled
          : defaults.settings.notificationsEnabled,
      isCustomGoal:
        typeof rawSettings.isCustomGoal === "boolean"
          ? rawSettings.isCustomGoal
          : defaults.settings.isCustomGoal,
    },
    completedSlotsByDate,
    extraMlByDate,
  };
}

function sanitizeIsoTimestamp(raw: unknown): string {
  if (typeof raw === "string" && raw.length <= 40 && !Number.isNaN(Date.parse(raw))) {
    return new Date(raw).toISOString();
  }
  return new Date().toISOString();
}

export function sanitizePersistedEnvelope(
  parsed: Record<string, unknown>,
  referenceDate: Date = new Date()
): PersistedStateV4 {
  return {
    schemaVersion: 4,
    updatedAt: sanitizeIsoTimestamp(parsed.updatedAt),
    onboardingCompleted: Boolean(parsed.onboardingCompleted),
    profile: sanitizeProfile(parsed.profile),
    progress: sanitizeProgress(parsed.progress, referenceDate),
    swappedExercises: sanitizeSwaps(parsed.swappedExercises),
    hydration: sanitizeHydration(parsed.hydration),
  };
}

export function createInitialPersistedState(): PersistedStateV4 {
  return {
    schemaVersion: 4,
    updatedAt: new Date().toISOString(),
    onboardingCompleted: false,
    profile: createDefaultProfile(),
    progress: {
      completedSessions: [],
      sessionDates: [],
      streak: 0,
      bestStreak: 0,
      intensityOffset: 0,
      totalMinutesTrained: 0,
      weightLog: [],
      history: [],
      unlockedSkillIds: [],
    },
    swappedExercises: {},
    hydration: createDefaultHydrationState(),
  };
}

export function loadPersistedState(
  storage: Pick<Storage, "getItem" | "setItem"> = window.localStorage,
  referenceDate: Date = new Date()
): PersistedStateV4 {
  try {
    const rawV4 = storage.getItem(STORAGE_KEY_V4);
    if (rawV4) {
      const parsed = JSON.parse(rawV4) as Record<string, unknown>;
      return sanitizePersistedEnvelope(parsed, referenceDate);
    }

    const rawV3 = storage.getItem(LEGACY_STORAGE_KEY_V3);
    if (rawV3) {
      const parsedV3 = JSON.parse(rawV3) as Record<string, unknown>;
      const migrated: PersistedStateV4 = {
        schemaVersion: 4,
        updatedAt: new Date().toISOString(),
        onboardingCompleted: true,
        profile: sanitizeProfile(parsedV3.profile),
        progress: sanitizeProgress(parsedV3.progress, referenceDate),
        swappedExercises: {},
        hydration: createDefaultHydrationState(),
      };
      savePersistedState(migrated, storage);
      return migrated;
    }
  } catch {
    return createInitialPersistedState();
  }

  return createInitialPersistedState();
}

export function savePersistedState(
  state: PersistedStateV4,
  storage: Pick<Storage, "setItem"> = window.localStorage
): void {
  try {
    const payload: PersistedStateV4 = {
      ...state,
      schemaVersion: 4,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(STORAGE_KEY_V4, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode errors safely
  }
}

export function clearPersistedState(
  storage: Pick<Storage, "removeItem"> = window.localStorage
): void {
  try {
    storage.removeItem(STORAGE_KEY_V4);
    storage.removeItem(LEGACY_STORAGE_KEY_V3);
    storage.removeItem(WATER_NOTIFIED_KEY);
  } catch {
    // Ignore storage errors safely
  }
}
