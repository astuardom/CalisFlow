import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildWorkoutSteps } from "../domain/planGenerator";
import type { InjuryType, WorkoutDay, WorkoutStep } from "../domain/types";
import { playBeep } from "../services/audio";
import { speakCue, stopVoiceCoach } from "../services/voiceCoach";

export type TimerPhase = "idle" | "prep" | "work" | "rest";

export interface WorkoutTimerState {
  phase: TimerPhase;
  totalSeconds: number;
  remainingSeconds: number;
  isPaused: boolean;
  restKind: WorkoutStep["restKind"];
}

export interface UseWorkoutSessionOptions {
  initialAutoFlow: boolean;
  initialVoiceEnabled: boolean;
  includeWarmup?: boolean;
  includeCooldown?: boolean;
  injuries?: InjuryType[];
  onWorkoutComplete: (elapsedSeconds: number, totalSteps: number) => void;
  onAutoFlowChange?: (next: boolean) => void;
  onVoiceEnabledChange?: (next: boolean) => void;
}

export interface UseWorkoutSessionResult {
  steps: WorkoutStep[];
  stepIdx: number;
  currentStep: WorkoutStep | null;
  completedStepsCount: number;
  totalStepsCount: number;
  timer: WorkoutTimerState;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  tempoEnabled: boolean;
  autoFlow: boolean;
  isFinished: boolean;
  elapsedSeconds: number;
  toggleSound: () => void;
  toggleVoice: () => void;
  toggleTempo: () => void;
  toggleAutoFlow: () => void;
  startWorkManually: () => void;
  resetActiveTimer: () => void;
  completeCurrentStep: () => void;
  togglePauseTimer: () => void;
  adjustTimerSeconds: (delta: number) => void;
  skipPrep: () => void;
  skipRest: () => void;
  goToPreviousStep: () => void;
}

const INITIAL_PREP_SECONDS = 5;
const TRANSITION_PREP_SECONDS = 3;

export function useWorkoutSession(
  day: WorkoutDay | undefined,
  options: UseWorkoutSessionOptions
): UseWorkoutSessionResult {
  const {
    initialAutoFlow,
    initialVoiceEnabled,
    includeWarmup = false,
    includeCooldown = false,
    injuries = [],
    onWorkoutComplete,
    onAutoFlowChange,
    onVoiceEnabledChange,
  } = options;

  const steps = useMemo(
    () => buildWorkoutSteps(day, { includeWarmup, includeCooldown, injuries }),
    [day, includeWarmup, includeCooldown, injuries]
  );
  const totalStepsCount = steps.length;

  const [stepIdx, setStepIdx] = useState(0);
  const [completedStepsCount, setCompletedStepsCount] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(initialVoiceEnabled);
  const [tempoEnabled, setTempoEnabled] = useState(false);
  const [autoFlow, setAutoFlow] = useState(initialAutoFlow);
  const [isFinished, setIsFinished] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [timer, setTimer] = useState<WorkoutTimerState>(() =>
    initialAutoFlow && totalStepsCount > 0
      ? {
          phase: "prep",
          totalSeconds: INITIAL_PREP_SECONDS,
          remainingSeconds: INITIAL_PREP_SECONDS,
          isPaused: false,
          restKind: "none",
        }
      : {
          phase: "idle",
          totalSeconds: 0,
          remainingSeconds: 0,
          isPaused: false,
          restKind: "none",
        }
  );

  const startedAtRef = useRef<number>(Date.now());
  const phaseEndAtRef = useRef<number | null>(
    initialAutoFlow && totalStepsCount > 0 ? Date.now() + INITIAL_PREP_SECONDS * 1000 : null
  );
  const lastBeepSecRef = useRef<number | null>(null);
  const lastTempoSecRef = useRef<number | null>(null);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;
  const tempoEnabledRef = useRef(tempoEnabled);
  tempoEnabledRef.current = tempoEnabled;
  const autoFlowRef = useRef(autoFlow);
  autoFlowRef.current = autoFlow;

  const currentStep = steps[stepIdx] ?? null;

  // Announce initial prep cue when entering hands-free mode & stop speech on unmount
  useEffect(() => {
    if (initialAutoFlow && steps[0]) {
      const first = steps[0];
      const prefix =
        first.block === "warmup"
          ? "Calentamiento. Prepárate para"
          : "Prepárate para comenzar con";
      speakCue(`${prefix} ${first.exercise.name}, ${first.targetLabel}`, initialVoiceEnabled);
    }
    return () => {
      stopVoiceCoach();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep mobile screen awake while training
  useEffect(() => {
    if (isFinished) return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
    };

    if (nav.wakeLock?.request) {
      nav.wakeLock
        .request("screen")
        .then((sentinel) => {
          wakeLock = sentinel;
        })
        .catch(() => {});
    }

    return () => {
      if (wakeLock) {
        void wakeLock.release().catch(() => {});
      }
    };
  }, [isFinished]);

  const startPhaseTimer = useCallback(
    (
      phase: Exclude<TimerPhase, "idle">,
      seconds: number,
      restKind: WorkoutStep["restKind"] = "none"
    ) => {
      const safeSeconds = Math.max(1, Math.round(seconds));
      phaseEndAtRef.current = Date.now() + safeSeconds * 1000;
      lastBeepSecRef.current = null;
      lastTempoSecRef.current = null;
      setTimer({
        phase,
        totalSeconds: safeSeconds,
        remainingSeconds: safeSeconds,
        isPaused: false,
        restKind,
      });
    },
    []
  );

  const clearPhaseTimer = useCallback(() => {
    phaseEndAtRef.current = null;
    lastBeepSecRef.current = null;
    lastTempoSecRef.current = null;
    setTimer({
      phase: "idle",
      totalSeconds: 0,
      remainingSeconds: 0,
      isPaused: false,
      restKind: "none",
    });
  }, []);

  const beginNextStepAfterRest = useCallback(
    (nextStep: WorkoutStep | undefined) => {
      if (!nextStep) {
        clearPhaseTimer();
        return;
      }
      if (!autoFlowRef.current) {
        playBeep("go", soundEnabledRef.current);
        clearPhaseTimer();
        return;
      }
      if (nextStep.needsTransitionPrep) {
        playBeep("tick", soundEnabledRef.current);
        const blockLabel =
          nextStep.block === "cooldown"
            ? "Vuelta a la calma."
            : nextStep.block === "warmup"
              ? "Calentamiento."
              : "Siguiente ejercicio.";
        speakCue(
          `${blockLabel} Prepárate para ${nextStep.exercise.name}, ${nextStep.targetLabel}`,
          voiceEnabledRef.current
        );
        startPhaseTimer("prep", TRANSITION_PREP_SECONDS);
        return;
      }
      playBeep("go", soundEnabledRef.current);
      speakCue(`¡Vamos! ${nextStep.targetLabel}`, voiceEnabledRef.current);
      startPhaseTimer("work", nextStep.workSeconds);
    },
    [clearPhaseTimer, startPhaseTimer]
  );

  const completeCurrentStep = useCallback(() => {
    if (!currentStep || isFinished) return;

    playBeep("complete", soundEnabledRef.current);
    const nextCompleted = Math.min(totalStepsCount, completedStepsCount + 1);
    setCompletedStepsCount(nextCompleted);

    const nextIdx = stepIdx + 1;
    if (nextIdx >= totalStepsCount) {
      clearPhaseTimer();
      const totalElapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      setElapsedSeconds(totalElapsed);
      setIsFinished(true);
      playBeep("finish", soundEnabledRef.current);
      speakCue("¡Sesión completada! Excelente trabajo en casa.", voiceEnabledRef.current);
      onWorkoutComplete(totalElapsed, totalStepsCount);
      return;
    }

    const upcoming = steps[nextIdx];
    setStepIdx(nextIdx);
    if (currentStep.restAfterSeconds > 0) {
      const restPhrase =
        currentStep.restKind === "rung"
          ? `Descanso corto de ${currentStep.restAfterSeconds} segundos. Siguiente peldaño: ${upcoming.targetLabel}.`
          : `Descansa ${currentStep.restAfterSeconds} segundos. Siguiente: ${upcoming.exercise.name}.`;
      speakCue(restPhrase, voiceEnabledRef.current);
      startPhaseTimer("rest", currentStep.restAfterSeconds, currentStep.restKind);
    } else {
      beginNextStepAfterRest(upcoming);
    }
  }, [
    beginNextStepAfterRest,
    clearPhaseTimer,
    completedStepsCount,
    currentStep,
    isFinished,
    onWorkoutComplete,
    startPhaseTimer,
    stepIdx,
    steps,
    totalStepsCount,
  ]);

  const completeStepRef = useRef(completeCurrentStep);
  completeStepRef.current = completeCurrentStep;

  const beginAfterRestRef = useRef(beginNextStepAfterRest);
  beginAfterRestRef.current = beginNextStepAfterRest;

  // Drift-free Date.now() countdown loop
  useEffect(() => {
    if (timer.phase === "idle" || timer.isPaused || isFinished) return;

    const tick = () => {
      if (phaseEndAtRef.current === null) return;
      const msLeft = phaseEndAtRef.current - Date.now();
      const secLeft = Math.max(0, Math.ceil(msLeft / 1000));

      if (secLeft <= 3 && secLeft > 0 && lastBeepSecRef.current !== secLeft) {
        lastBeepSecRef.current = secLeft;
        playBeep("tick", soundEnabledRef.current);
      } else if (
        timer.phase === "work" &&
        tempoEnabledRef.current &&
        !currentStep?.exercise.isTimeBased &&
        secLeft > 3 &&
        lastTempoSecRef.current !== secLeft
      ) {
        lastTempoSecRef.current = secLeft;
        playBeep("tempo", soundEnabledRef.current);
      }

      if (msLeft <= 0) {
        if (timer.phase === "prep") {
          const workDuration = currentStep?.workSeconds ?? 30;
          playBeep("go", soundEnabledRef.current);
          speakCue("¡Vamos!", voiceEnabledRef.current);
          startPhaseTimer("work", workDuration);
          return;
        }
        if (timer.phase === "work") {
          completeStepRef.current();
          return;
        }
        if (timer.phase === "rest") {
          beginAfterRestRef.current(currentStep ?? undefined);
          return;
        }
      }

      setTimer((prev) =>
        prev.remainingSeconds === secLeft ? prev : { ...prev, remainingSeconds: secLeft }
      );
    };

    const intervalId = window.setInterval(tick, 150);
    return () => window.clearInterval(intervalId);
  }, [
    currentStep,
    isFinished,
    startPhaseTimer,
    timer.isPaused,
    timer.phase,
  ]);

  const startWorkManually = useCallback(() => {
    if (!currentStep) return;
    speakCue(`Prepárate para ${currentStep.exercise.name}`, voiceEnabledRef.current);
    startPhaseTimer("prep", TRANSITION_PREP_SECONDS);
  }, [currentStep, startPhaseTimer]);

  const resetActiveTimer = useCallback(() => {
    stopVoiceCoach();
    if (!currentStep) {
      clearPhaseTimer();
      return;
    }
    if (autoFlowRef.current) {
      startPhaseTimer("prep", TRANSITION_PREP_SECONDS);
    } else {
      clearPhaseTimer();
    }
  }, [clearPhaseTimer, currentStep, startPhaseTimer]);

  const togglePauseTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.phase === "idle") return prev;
      if (prev.isPaused) {
        phaseEndAtRef.current = Date.now() + prev.remainingSeconds * 1000;
        return { ...prev, isPaused: false };
      }
      stopVoiceCoach();
      const remaining =
        phaseEndAtRef.current !== null
          ? Math.max(1, Math.ceil((phaseEndAtRef.current - Date.now()) / 1000))
          : prev.remainingSeconds;
      phaseEndAtRef.current = null;
      return { ...prev, remainingSeconds: remaining, isPaused: true };
    });
  }, []);

  const adjustTimerSeconds = useCallback((delta: number) => {
    setTimer((prev) => {
      if (prev.phase !== "rest" && prev.phase !== "work") return prev;
      const nextRemaining = Math.max(5, Math.min(180, prev.remainingSeconds + delta));
      const nextTotal = Math.max(prev.totalSeconds, nextRemaining);
      if (!prev.isPaused) {
        phaseEndAtRef.current = Date.now() + nextRemaining * 1000;
      }
      return {
        ...prev,
        remainingSeconds: nextRemaining,
        totalSeconds: nextTotal,
      };
    });
  }, []);

  const skipPrep = useCallback(() => {
    if (timer.phase !== "prep" || !currentStep) return;
    playBeep("go", soundEnabledRef.current);
    speakCue("¡Vamos!", voiceEnabledRef.current);
    startPhaseTimer("work", currentStep.workSeconds);
  }, [currentStep, startPhaseTimer, timer.phase]);

  const skipRest = useCallback(() => {
    if (timer.phase !== "rest") return;
    beginNextStepAfterRest(currentStep ?? undefined);
  }, [beginNextStepAfterRest, currentStep, timer.phase]);

  const goToPreviousStep = useCallback(() => {
    if (stepIdx <= 0) return;
    stopVoiceCoach();
    const prevIdx = stepIdx - 1;
    setStepIdx(prevIdx);
    setCompletedStepsCount((prev) => Math.max(0, prev - 1));
    if (autoFlowRef.current) {
      startPhaseTimer("prep", TRANSITION_PREP_SECONDS);
    } else {
      clearPhaseTimer();
    }
  }, [clearPhaseTimer, startPhaseTimer, stepIdx]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) stopVoiceCoach();
      onVoiceEnabledChange?.(next);
      return next;
    });
  }, [onVoiceEnabledChange]);

  const toggleTempo = useCallback(() => {
    setTempoEnabled((prev) => !prev);
  }, []);

  const toggleAutoFlow = useCallback(() => {
    setAutoFlow((prev) => {
      const next = !prev;
      onAutoFlowChange?.(next);
      if (next && timer.phase === "idle" && currentStep) {
        startPhaseTimer("prep", TRANSITION_PREP_SECONDS);
      }
      return next;
    });
  }, [currentStep, onAutoFlowChange, startPhaseTimer, timer.phase]);

  return {
    steps,
    stepIdx,
    currentStep,
    completedStepsCount,
    totalStepsCount,
    timer,
    soundEnabled,
    voiceEnabled,
    tempoEnabled,
    autoFlow,
    isFinished,
    elapsedSeconds,
    toggleSound,
    toggleVoice,
    toggleTempo,
    toggleAutoFlow,
    startWorkManually,
    resetActiveTimer,
    completeCurrentStep,
    togglePauseTimer,
    adjustTimerSeconds,
    skipPrep,
    skipRest,
    goToPreviousStep,
  };
}
