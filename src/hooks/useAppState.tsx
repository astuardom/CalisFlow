import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { sanitizeBiometricValue } from "../domain/biometrics";
import {
  addExtraWaterForDate,
  calculateRecommendedWater,
  markNextHydrationSlotDone,
  toggleHydrationSlotForDate,
} from "../domain/hydration";
import { clampDayIndex, toggleEquipmentOption, toggleInjuryOption } from "../domain/profileRules";
import {
  applySessionRpeFeedback,
  logWeightEntry,
  recordCompletedSession,
} from "../domain/progressRules";
import { toggleSkillNode } from "../domain/skillTrees";
import type {
  AppView,
  EquipmentType,
  HydrationSettings,
  HydrationSlot,
  HydrationState,
  InjuryType,
  PersistedStateV4,
  RpeFeedback,
  UserProfile,
  WorkoutProgress,
} from "../domain/types";
import {
  clearPersistedState,
  createInitialPersistedState,
  loadPersistedState,
  savePersistedState,
} from "../services/storage";

interface CompleteWorkoutMeta {
  dayTitle: string;
  durationSeconds: number;
  totalBlocks: number;
}

interface AppStateContextValue {
  view: AppView;
  onboardingStep: number;
  onboardingCompleted: boolean;
  persistedState: PersistedStateV4;
  profile: UserProfile;
  progress: WorkoutProgress;
  hydration: HydrationState;
  swappedExercises: Record<string, string>;
  selectedWeek: number;
  selectedDayIndex: number;
  activeWorkoutDayIdx: number;
  setView: (view: AppView) => void;
  goHome: () => void;
  startOnboarding: (step?: number) => void;
  setOnboardingStep: (step: number) => void;
  completeOnboarding: () => void;
  updateProfileField: <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => void;
  toggleInjury: (injury: InjuryType) => void;
  toggleEquipment: (equipment: EquipmentType) => void;
  selectWeek: (week: number) => void;
  selectDay: (index: number) => void;
  swapExerciseAtSlot: (week: number, dayIdx: number, slotIdx: number, exerciseId: string) => void;
  startWorkoutForDay: (dayIdx: number) => void;
  completeWorkoutSession: (
    week: number,
    dayNumber: number,
    meta: CompleteWorkoutMeta
  ) => { streak: number; historyId: string; intensityOffset: number };
  submitSessionRpe: (historyId: string, rpe: RpeFeedback) => number;
  resetIntensityOffset: () => void;
  recordWeight: (weightKg: number) => void;
  toggleSkill: (skillId: string) => boolean;
  importStateBackup: (imported: PersistedStateV4) => void;
  applyCloudState: (remote: PersistedStateV4) => void;
  clearLocalStateOnSignOut: () => void;
  updateHydrationSettings: (patch: Partial<HydrationSettings>) => void;
  toggleHydrationSlot: (slotId: string) => void;
  markNextHydrationDone: () => HydrationSlot | null;
  addExtraWater: (deltaMl: number) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const AUTO_HYDRATION_UPGRADE_KEY = "calisflow_auto_hydration_v1";

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedStateV4>(() => loadPersistedState());
  const [view, setViewState] = useState<AppView>(() =>
    persisted.onboardingCompleted ? "overview" : "landing"
  );
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [activeWorkoutDayIdx, setActiveWorkoutDayIdx] = useState(0);

  // One-time upgrade so users who already created a plan before auto-hydration get reminders enabled automatically
  useEffect(() => {
    if (!persisted.onboardingCompleted) return;
    try {
      if (window.localStorage.getItem(AUTO_HYDRATION_UPGRADE_KEY) === "1") return;
      window.localStorage.setItem(AUTO_HYDRATION_UPGRADE_KEY, "1");
    } catch {
      return;
    }
    if (!persisted.hydration.settings.notificationsEnabled) {
      setPersisted((prev) => ({
        ...prev,
        hydration: {
          ...prev.hydration,
          settings: {
            ...prev.hydration.settings,
            notificationsEnabled: true,
          },
        },
      }));
    }
  }, [persisted.hydration.settings.notificationsEnabled, persisted.onboardingCompleted]);

  useEffect(() => {
    if (persisted.onboardingCompleted) {
      savePersistedState(persisted);
    }
  }, [persisted]);

  const safeDayIndex = clampDayIndex(selectedDayIndex, persisted.profile.daysPerWeek);

  const setView = useCallback((nextView: AppView) => {
    setViewState(nextView);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const goHome = useCallback(() => {
    setView(persisted.onboardingCompleted ? "overview" : "landing");
  }, [persisted.onboardingCompleted, setView]);

  const startOnboarding = useCallback(
    (step: number = 1) => {
      setOnboardingStep(Math.min(6, Math.max(1, step)));
      setView("onboarding");
    },
    [setView]
  );

  const completeOnboarding = useCallback(() => {
    setPersisted((prev) => {
      const weightLog =
        prev.progress.weightLog.length > 0
          ? prev.progress.weightLog
          : logWeightEntry([], prev.profile.weight);
      const recommended = calculateRecommendedWater(prev.profile);
      const shouldAutoEnableNotifications = !prev.onboardingCompleted
        ? true
        : prev.hydration.settings.notificationsEnabled;
      const nextHydration = {
        ...prev.hydration,
        settings: {
          ...prev.hydration.settings,
          dailyGoalMl: prev.hydration.settings.isCustomGoal
            ? prev.hydration.settings.dailyGoalMl
            : recommended.dailyGoalMl,
          notificationsEnabled: shouldAutoEnableNotifications,
        },
      };
      const next: PersistedStateV4 = {
        ...prev,
        onboardingCompleted: true,
        progress: {
          ...prev.progress,
          weightLog,
        },
        hydration: nextHydration,
      };
      savePersistedState(next);
      return next;
    });
    setView("analyzing");
  }, [setView]);

  const updateProfileField = useCallback(
    <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
      setPersisted((prev) => {
        let nextValue = value;
        if (key === "age" || key === "height" || key === "weight" || key === "targetWeight") {
          nextValue = sanitizeBiometricValue(key, value) as UserProfile[K];
        }
        const nextProfile: UserProfile = {
          ...prev.profile,
          [key]: nextValue,
        };
        if (key === "daysPerWeek") {
          setSelectedDayIndex((idx) => clampDayIndex(idx, Number(nextValue)));
        }
        return {
          ...prev,
          profile: nextProfile,
        };
      });
    },
    []
  );

  const toggleInjury = useCallback((injury: InjuryType) => {
    setPersisted((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        injuries: toggleInjuryOption(prev.profile.injuries, injury),
      },
    }));
  }, []);

  const toggleEquipment = useCallback((equipment: EquipmentType) => {
    setPersisted((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        equipment: toggleEquipmentOption(prev.profile.equipment, equipment),
      },
    }));
  }, []);

  const selectWeek = useCallback((week: number) => {
    setSelectedWeek(Math.min(4, Math.max(1, week)));
  }, []);

  const selectDay = useCallback(
    (index: number) => {
      setSelectedDayIndex(clampDayIndex(index, persisted.profile.daysPerWeek));
    },
    [persisted.profile.daysPerWeek]
  );

  const swapExerciseAtSlot = useCallback(
    (week: number, dayIdx: number, slotIdx: number, exerciseId: string) => {
      const swapKey = `${week}-${dayIdx}-${slotIdx}`;
      setPersisted((prev) => ({
        ...prev,
        swappedExercises: {
          ...prev.swappedExercises,
          [swapKey]: String(exerciseId),
        },
      }));
    },
    []
  );

  const startWorkoutForDay = useCallback(
    (dayIdx: number) => {
      const clamped = clampDayIndex(dayIdx, persisted.profile.daysPerWeek);
      setActiveWorkoutDayIdx(clamped);
      setView("workout");
    },
    [persisted.profile.daysPerWeek, setView]
  );

  const completeWorkoutSession = useCallback(
    (week: number, dayNumber: number, meta: CompleteWorkoutMeta) => {
      const sessionKey = `W${week}-D${dayNumber}`;
      const result = recordCompletedSession(persisted.progress, sessionKey, meta);
      setPersisted((prev) => ({
        ...prev,
        progress: recordCompletedSession(prev.progress, sessionKey, meta).progress,
      }));
      return {
        streak: result.progress.streak,
        historyId: result.historyId,
        intensityOffset: result.progress.intensityOffset,
      };
    },
    [persisted.progress]
  );

  const submitSessionRpe = useCallback(
    (historyId: string, rpe: RpeFeedback): number => {
      const preview = applySessionRpeFeedback(persisted.progress, historyId, rpe);
      setPersisted((prev) => ({
        ...prev,
        progress: applySessionRpeFeedback(prev.progress, historyId, rpe),
      }));
      return preview.intensityOffset;
    },
    [persisted.progress]
  );

  const resetIntensityOffset = useCallback(() => {
    setPersisted((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        intensityOffset: 0,
      },
    }));
  }, []);

  const recordWeight = useCallback((weightKg: number) => {
    const safeWeight = sanitizeBiometricValue("weight", weightKg);
    setPersisted((prev) => {
      const nextProfile = { ...prev.profile, weight: safeWeight };
      const nextHydration = prev.hydration.settings.isCustomGoal
        ? prev.hydration
        : {
            ...prev.hydration,
            settings: {
              ...prev.hydration.settings,
              dailyGoalMl: calculateRecommendedWater(nextProfile).dailyGoalMl,
            },
          };
      return {
        ...prev,
        profile: nextProfile,
        progress: {
          ...prev.progress,
          weightLog: logWeightEntry(prev.progress.weightLog, safeWeight),
        },
        hydration: nextHydration,
      };
    });
  }, []);

  const toggleSkill = useCallback(
    (skillId: string): boolean => {
      const willUnlock = !persisted.progress.unlockedSkillIds.includes(skillId);
      setPersisted((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        progress: {
          ...prev.progress,
          unlockedSkillIds: toggleSkillNode(prev.progress.unlockedSkillIds, skillId),
        },
      }));
      return willUnlock;
    },
    [persisted.progress.unlockedSkillIds]
  );

  const importStateBackup = useCallback(
    (imported: PersistedStateV4) => {
      const normalized: PersistedStateV4 = {
        ...imported,
        updatedAt: new Date().toISOString(),
        onboardingCompleted: true,
      };
      setPersisted(normalized);
      savePersistedState(normalized);
      setSelectedDayIndex(0);
      setView("overview");
    },
    [setView]
  );

  const applyCloudState = useCallback((remote: PersistedStateV4) => {
    setPersisted(remote);
    if (remote.onboardingCompleted) {
      savePersistedState(remote);
      setViewState((curr) => (curr === "landing" ? "overview" : curr));
    } else {
      clearPersistedState();
      setViewState("landing");
    }
  }, []);

  const clearLocalStateOnSignOut = useCallback(() => {
    clearPersistedState();
    setPersisted(createInitialPersistedState());
    setSelectedWeek(1);
    setSelectedDayIndex(0);
    setViewState("landing");
  }, []);

  const updateHydrationSettings = useCallback((patch: Partial<HydrationSettings>) => {
    setPersisted((prev) => {
      const nextStart = patch.startHour ?? prev.hydration.settings.startHour;
      const rawEnd = patch.endHour ?? prev.hydration.settings.endHour;
      const nextEnd = Math.max(Math.min(23, nextStart + 4), Math.min(23, rawEnd));
      return {
        ...prev,
        hydration: {
          ...prev.hydration,
          settings: {
            ...prev.hydration.settings,
            ...patch,
            startHour: nextStart,
            endHour: nextEnd,
          },
        },
      };
    });
  }, []);

  const toggleHydrationSlot = useCallback((slotId: string) => {
    setPersisted((prev) => ({
      ...prev,
      hydration: toggleHydrationSlotForDate(prev.hydration, slotId),
    }));
  }, []);

  const markNextHydrationDone = useCallback((): HydrationSlot | null => {
    const preview = markNextHydrationSlotDone(persisted.hydration);
    setPersisted((prev) => ({
      ...prev,
      hydration: markNextHydrationSlotDone(prev.hydration).state,
    }));
    return preview.markedSlot;
  }, [persisted.hydration]);

  const addExtraWater = useCallback((deltaMl: number) => {
    setPersisted((prev) => ({
      ...prev,
      hydration: addExtraWaterForDate(prev.hydration, deltaMl),
    }));
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      view,
      onboardingStep,
      onboardingCompleted: persisted.onboardingCompleted,
      persistedState: persisted,
      profile: persisted.profile,
      progress: persisted.progress,
      hydration: persisted.hydration,
      swappedExercises: persisted.swappedExercises,
      selectedWeek,
      selectedDayIndex: safeDayIndex,
      activeWorkoutDayIdx: clampDayIndex(activeWorkoutDayIdx, persisted.profile.daysPerWeek),
      setView,
      goHome,
      startOnboarding,
      setOnboardingStep,
      completeOnboarding,
      updateProfileField,
      toggleInjury,
      toggleEquipment,
      selectWeek,
      selectDay,
      swapExerciseAtSlot,
      startWorkoutForDay,
      completeWorkoutSession,
      submitSessionRpe,
      resetIntensityOffset,
      recordWeight,
      toggleSkill,
      importStateBackup,
      applyCloudState,
      clearLocalStateOnSignOut,
      updateHydrationSettings,
      toggleHydrationSlot,
      markNextHydrationDone,
      addExtraWater,
    }),
    [
      view,
      onboardingStep,
      persisted,
      selectedWeek,
      safeDayIndex,
      activeWorkoutDayIdx,
      setView,
      goHome,
      startOnboarding,
      completeOnboarding,
      updateProfileField,
      toggleInjury,
      toggleEquipment,
      selectWeek,
      selectDay,
      swapExerciseAtSlot,
      startWorkoutForDay,
      completeWorkoutSession,
      submitSessionRpe,
      resetIntensityOffset,
      recordWeight,
      toggleSkill,
      importStateBackup,
      applyCloudState,
      clearLocalStateOnSignOut,
      updateHydrationSettings,
      toggleHydrationSlot,
      markNextHydrationDone,
      addExtraWater,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider");
  }
  return ctx;
}
