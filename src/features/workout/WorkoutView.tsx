import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Cloud,
  Home,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
  TrendingUp,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useCallback, useState } from "react";
import { ExerciseGif } from "../../components/ui/ExerciseGif";
import { WorkoutMediaStage } from "../../components/ui/WorkoutMediaStage";
import { MUSCLE_LABELS } from "../../data/constants";
import type {
  InjuryType,
  RpeFeedback,
  WorkoutDay,
  WorkoutPhaseBlock,
  WorkoutStep,
  WorkoutSummary,
} from "../../domain/types";
import { useWorkoutSession } from "../../hooks/useWorkoutSession";

interface WorkoutViewProps {
  day: WorkoutDay | undefined;
  selectedWeek: number;
  initialAutoFlow: boolean;
  initialVoiceEnabled: boolean;
  includeWarmup: boolean;
  includeCooldown: boolean;
  injuries: InjuryType[];
  onAutoFlowChange: (next: boolean) => void;
  onVoiceEnabledChange: (next: boolean) => void;
  onExit: () => void;
  onCompleteSession: (
    week: number,
    dayNumber: number,
    meta: { dayTitle: string; durationSeconds: number; totalBlocks: number }
  ) => { streak: number; historyId: string; intensityOffset: number };
  onSubmitRpe: (historyId: string, rpe: RpeFeedback) => number;
  isCloudSignedIn?: boolean;
  onOpenAuth?: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

interface TimerRingProps {
  remaining: number;
  total: number;
  phaseLabel: string;
  accentClass?: string;
  size?: "lg" | "sm";
}

function TimerRing({
  remaining,
  total,
  phaseLabel,
  accentClass = "stroke-volt",
  size = "lg",
}: TimerRingProps) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 1;
  const offset = circumference * (1 - ratio);
  const boxClass = size === "sm" ? "w-24 h-24" : "w-44 h-44 mx-auto my-2";
  const textClass = size === "sm" ? "text-2xl" : "text-5xl";

  return (
    <div className={`relative ${boxClass} flex items-center justify-center shrink-0`}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#2A2F3A" strokeWidth="9" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          className={accentClass}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 180ms linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {size === "lg" && <span className="text-xs font-semibold text-canvas/70">{phaseLabel}</span>}
        <span className={`font-telemetry ${textClass} font-bold text-canvas leading-none`}>
          {remaining}s
        </span>
      </div>
    </div>
  );
}

function LadderRungsBar({ step }: { step: WorkoutStep }) {
  const rungs = step.exercise.ladderRungs;
  if (step.exercise.scheme !== "ladder" || !rungs || step.rungIndex === undefined) {
    return null;
  }

  return (
    <div
      aria-label={`Escalera ronda ${step.roundNumber} de ${step.totalRounds}`}
      className="flex flex-wrap items-center justify-center gap-1.5 mt-2.5"
    >
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-canvas/70 mr-1">
        <TrendingUp className="w-3.5 h-3.5 text-volt" aria-hidden="true" />
        Ronda {step.roundNumber}/{step.totalRounds}
      </span>
      {rungs.map((reps, idx) => {
        const isDone = idx < step.rungIndex!;
        const isCurrent = idx === step.rungIndex!;
        return (
          <span
            key={idx}
            className={`font-telemetry text-xs font-bold px-2.5 py-1 rounded-lg border transition-colors ${
              isCurrent
                ? "bg-volt text-obsidian border-volt"
                : isDone
                  ? "bg-obsidian text-volt border-volt/40"
                  : "bg-obsidian text-canvas/55 border-obsidian-border"
            }`}
          >
            {reps}
            {isDone ? " ✓" : ""}
          </span>
        );
      })}
    </div>
  );
}

function getRestHeading(restKind: WorkoutStep["restKind"]): string {
  if (restKind === "rung") return "Micro-descanso entre peldaños";
  if (restKind === "exercise") return "Descanso · Cambio de ejercicio";
  return "Tiempo de recuperación";
}

function getBlockBadge(block: WorkoutPhaseBlock): { label: string; className: string } | null {
  if (block === "warmup") {
    return {
      label: "Calentamiento articular",
      className: "bg-kinetic/20 border-kinetic text-kinetic-border",
    };
  }
  if (block === "cooldown") {
    return {
      label: "Vuelta a la calma",
      className: "bg-recovery/30 border-recovery-border/50 text-emerald-200",
    };
  }
  return null;
}

export function WorkoutView({
  day,
  selectedWeek,
  initialAutoFlow,
  initialVoiceEnabled,
  includeWarmup,
  includeCooldown,
  injuries,
  onAutoFlowChange,
  onVoiceEnabledChange,
  onExit,
  onCompleteSession,
  onSubmitRpe,
  isCloudSignedIn = false,
  onOpenAuth,
}: WorkoutViewProps) {
  const [confirmingExit, setConfirmingExit] = useState(false);
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  const [selectedRpe, setSelectedRpe] = useState<RpeFeedback | null>(null);

  const handleFinish = useCallback(
    (elapsedSeconds: number, totalSteps: number) => {
      if (!day) return;
      const updated = onCompleteSession(selectedWeek, day.dayNumber, {
        dayTitle: day.title,
        durationSeconds: elapsedSeconds,
        totalBlocks: totalSteps,
      });
      setSummary({
        historyId: updated.historyId,
        dayTitle: day.title,
        week: selectedWeek,
        dayNumber: day.dayNumber,
        totalExercises: day.exercises.length,
        totalSets: totalSteps,
        elapsedSeconds,
        streak: updated.streak,
        intensityOffset: updated.intensityOffset,
      });
    },
    [day, onCompleteSession, selectedWeek]
  );

  const session = useWorkoutSession(day, {
    initialAutoFlow,
    initialVoiceEnabled,
    includeWarmup,
    includeCooldown,
    injuries,
    onWorkoutComplete: handleFinish,
    onAutoFlowChange,
    onVoiceEnabledChange,
  });

  const handleSelectRpe = (rpe: RpeFeedback) => {
    if (!summary || selectedRpe) return;
    const nextOffset = onSubmitRpe(summary.historyId, rpe);
    setSelectedRpe(rpe);
    setSummary((prev) => (prev ? { ...prev, intensityOffset: nextOffset } : prev));
  };

  if (!day || !session.currentStep) {
    return (
      <div className="min-h-dvh bg-obsidian text-canvas flex items-center justify-center p-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="max-w-sm w-full bg-obsidian-card border border-obsidian-border rounded-3xl p-6 text-center space-y-4">
          <h1 className="text-xl font-extrabold">No hay ejercicios cargados</h1>
          <p className="text-sm text-canvas/70">
            Vuelve al plan semanal para recargar la sesión de hoy.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="w-full min-h-[48px] rounded-2xl bg-volt text-obsidian font-bold text-sm cursor-pointer"
          >
            Volver a mi plan
          </button>
        </div>
      </div>
    );
  }

  if (session.isFinished && summary) {
    return (
      <div className="min-h-dvh bg-obsidian text-canvas flex items-center justify-center p-4 sm:p-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="max-w-md w-full bg-obsidian-card border border-obsidian-border rounded-3xl p-6 sm:p-8 text-center animate-view-enter">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-volt/15 border border-volt/40 text-volt flex items-center justify-center mb-5">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          <span className="font-telemetry text-xs font-bold text-volt">
            Semana {summary.week} · Día {summary.dayNumber} completado
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-canvas mt-2">
            ¡Sesión terminada!
          </h1>
          <p className="text-sm text-canvas/75 mt-1">{summary.dayTitle}</p>

          <div className="grid grid-cols-3 gap-2.5 my-5">
            <div className="rounded-2xl bg-obsidian border border-obsidian-border p-3.5">
              <div className="text-xs text-canvas/65">Tiempo</div>
              <div className="font-telemetry text-lg font-bold text-canvas mt-1">
                {formatDuration(summary.elapsedSeconds)}
              </div>
            </div>
            <div className="rounded-2xl bg-obsidian border border-obsidian-border p-3.5">
              <div className="text-xs text-canvas/65">Bloques</div>
              <div className="font-telemetry text-lg font-bold text-volt mt-1">
                {summary.totalSets}
              </div>
            </div>
            <div className="rounded-2xl bg-obsidian border border-obsidian-border p-3.5">
              <div className="text-xs text-canvas/65">Racha</div>
              <div className="font-telemetry text-lg font-bold text-canvas mt-1">
                {summary.streak} d
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-obsidian border border-obsidian-border p-4 mb-5 text-left">
            <div className="text-xs font-bold text-canvas">
              ¿Cómo sentiste la intensidad? (Calibración inteligente)
            </div>
            <p className="text-xs text-canvas/65 mt-0.5 mb-3">
              Ajustaremos automáticamente reps, peldaños y descansos para tu próxima sesión.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "easy", label: "Fácil", sub: "+Nivel" },
                  { id: "ideal", label: "Ideal", sub: "Mantener" },
                  { id: "hard", label: "Intenso", sub: "Suavizar" },
                ] as const
              ).map((option) => {
                const active = selectedRpe === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={selectedRpe !== null}
                    onClick={() => handleSelectRpe(option.id)}
                    className={`min-h-[52px] rounded-xl border p-2 text-center cursor-pointer transition-colors disabled:cursor-default ${
                      active
                        ? "bg-volt text-obsidian border-volt"
                        : "bg-obsidian-card border-obsidian-border text-canvas hover:border-volt/60"
                    }`}
                  >
                    <div className="text-xs font-extrabold">{option.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        active ? "text-obsidian/80" : "text-canvas/65"
                      }`}
                    >
                      {option.sub}
                    </div>
                  </button>
                );
              })}
            </div>
            {selectedRpe && (
              <div className="text-xs font-semibold text-volt mt-2.5">
                {selectedRpe === "easy"
                  ? "Plan ajustado: subimos ligeramente repeticiones/peldaños para la próxima sesión."
                  : selectedRpe === "hard"
                    ? "Plan ajustado: añadimos descanso extra y bajamos la carga para cuidar la técnica."
                    : "Calibración guardada: mantenemos tu progresión actual."}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="w-full min-h-[54px] rounded-2xl bg-volt hover:bg-volt-hover text-obsidian font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            <span>Volver a mi plan</span>
          </button>

          {!isCloudSignedIn && onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="w-full min-h-[46px] mt-2.5 rounded-2xl bg-obsidian border border-obsidian-border hover:border-volt text-canvas text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Cloud className="w-4 h-4 text-volt" aria-hidden="true" />
              <span>Guardar mi racha y progreso en la nube (gratis)</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const step = session.currentStep;
  const currentEx = step.exercise;
  const blockBadge = getBlockBadge(step.block);
  const isPrep = session.timer.phase === "prep";
  const isWorkRunning = session.timer.phase === "work";
  const isResting = session.timer.phase === "rest";
  const canGoBack = session.stepIdx > 0;

  const handleRequestExit = () => {
    if (session.completedStepsCount > 0 || session.timer.phase !== "idle") {
      setConfirmingExit(true);
    } else {
      onExit();
    }
  };

  return (
    <div className="min-h-dvh bg-obsidian text-canvas flex flex-col">
      <div className="max-w-xl md:max-w-4xl w-full mx-auto px-4 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] flex-1 flex flex-col">
        {/* Barra superior de control */}
        <header className="flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={handleRequestExit}
            className="min-h-[44px] px-3 rounded-xl bg-obsidian-card border border-obsidian-border hover:border-canvas/40 text-canvas text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Salir</span>
          </button>

          <div className="text-center">
            <div className="font-telemetry text-xs font-bold text-volt">
              {step.block === "warmup"
                ? "Calentamiento"
                : step.block === "cooldown"
                  ? "Estiramiento"
                  : `Ejercicio ${step.exerciseIdx + 1} / ${day.exercises.length}`}
            </div>
            <div className="font-telemetry text-[11px] text-canvas/65">
              Bloque {session.completedStepsCount + 1} / {session.totalStepsCount}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-pressed={session.autoFlow}
              onClick={session.toggleAutoFlow}
              title="Avance automático sin pulsar siguiente"
              className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                session.autoFlow
                  ? "bg-volt/15 border-volt text-volt"
                  : "bg-obsidian-card border-obsidian-border text-canvas/70"
              }`}
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{session.autoFlow ? "Auto" : "Manual"}</span>
            </button>

            <button
              type="button"
              aria-pressed={session.voiceEnabled}
              onClick={session.toggleVoice}
              aria-label={session.voiceEnabled ? "Desactivar guía por voz" : "Activar guía por voz"}
              title="Guía por voz en español"
              className={`min-w-[42px] min-h-[42px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                session.voiceEnabled
                  ? "bg-volt/15 border-volt text-volt"
                  : "bg-obsidian-card border-obsidian-border text-canvas/70"
              }`}
            >
              {session.voiceEnabled ? (
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="hidden md:inline">Voz</span>
            </button>

            <button
              type="button"
              aria-pressed={session.tempoEnabled}
              onClick={session.toggleTempo}
              aria-label={session.tempoEnabled ? "Desactivar metrónomo de tempo" : "Activar metrónomo de tempo"}
              title="Pulso de tempo controlado (1s)"
              className={`min-w-[42px] min-h-[42px] px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                session.tempoEnabled
                  ? "bg-volt/15 border-volt text-volt"
                  : "bg-obsidian-card border-obsidian-border text-canvas/70"
              }`}
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Tempo</span>
            </button>

            <button
              type="button"
              onClick={session.toggleSound}
              aria-label={session.soundEnabled ? "Silenciar pitidos" : "Activar pitidos"}
              className="min-w-[42px] min-h-[42px] px-2.5 rounded-xl bg-obsidian-card border border-obsidian-border hover:border-canvas/40 text-canvas inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              {session.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-volt" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-canvas/60" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {/* Confirmación segura al salir */}
        {confirmingExit && (
          <div
            role="alertdialog"
            aria-label="Confirmar salida de entrenamiento"
            className="mb-4 p-4 rounded-2xl bg-obsidian-card border border-kinetic text-sm flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-canvas font-medium">
              ¿Salir ahora? Se perderá el avance de esta sesión.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmingExit(false)}
                className="min-h-[40px] px-3.5 rounded-xl bg-obsidian border border-obsidian-border text-canvas text-xs font-bold cursor-pointer"
              >
                Seguir
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[40px] px-3.5 rounded-xl bg-kinetic text-white text-xs font-bold cursor-pointer"
              >
                Sí, salir
              </button>
            </div>
          </div>
        )}

        {/* Progreso segmentado global */}
        <div
          role="progressbar"
          aria-label="Progreso total de la sesión"
          aria-valuenow={session.completedStepsCount}
          aria-valuemin={0}
          aria-valuemax={session.totalStepsCount}
          className="flex gap-1 mb-5"
        >
          {Array.from({ length: session.totalStepsCount }, (_, idx) => (
            <div
              key={idx}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx < session.completedStepsCount
                  ? "bg-volt"
                  : idx === session.completedStepsCount
                    ? "bg-kinetic"
                    : "bg-obsidian-border"
              }`}
            />
          ))}
        </div>

        {/* Tarjeta principal de foco: 1 columna en móvil vertical, 2 columnas en tablet/landscape/desktop */}
        <div className="bg-obsidian-card rounded-3xl p-4 sm:p-6 border border-obsidian-border flex-1 flex flex-col justify-between">
          {isPrep ? (
            <div className="flex-1 flex flex-col md:grid md:grid-cols-12 md:gap-6 md:items-center justify-between text-center md:text-left">
              <div className="md:col-span-6">
                <WorkoutMediaStage
                  exercise={currentEx}
                  block={step.block}
                  heightClass="min-h-44 sm:min-h-56 md:min-h-80"
                />
              </div>

              <div className="md:col-span-6 flex flex-col justify-between mt-4 md:mt-0">
                <div className="text-center">
                  <span className="inline-block font-telemetry text-xs font-bold px-3 py-1 rounded-full bg-kinetic/20 border border-kinetic text-kinetic-border">
                    Temporizador de comienzo · Prepárate
                  </span>

                  <h1 className="text-xl sm:text-2xl font-extrabold text-canvas mt-3 leading-tight">
                    {currentEx.name}
                  </h1>
                  <div className="font-telemetry text-base font-bold text-volt mt-1">
                    {step.targetLabel}
                  </div>
                  <LadderRungsBar step={step} />

                  <TimerRing
                    remaining={session.timer.remainingSeconds}
                    total={session.timer.totalSeconds}
                    phaseLabel={session.timer.isPaused ? "En pausa" : "Comienza en"}
                    accentClass="stroke-kinetic"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <button
                    type="button"
                    onClick={session.togglePauseTimer}
                    className="min-h-[50px] rounded-2xl bg-obsidian border border-obsidian-border hover:border-canvas/40 text-canvas font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {session.timer.isPaused ? (
                      <>
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Reanudar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>Pausar</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={session.skipPrep}
                    className="min-h-[50px] rounded-2xl bg-volt hover:bg-volt-hover text-obsidian font-extrabold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Empezar ya</span>
                    <SkipForward className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : isResting ? (
            <div className="flex-1 flex flex-col md:grid md:grid-cols-12 md:gap-6 md:items-center justify-between text-center">
              <div className="md:col-span-6">
                <span className="inline-block font-telemetry text-xs font-bold px-3 py-1 rounded-full bg-obsidian border border-obsidian-border text-volt">
                  {getRestHeading(session.timer.restKind)}
                </span>

                <TimerRing
                  remaining={session.timer.remainingSeconds}
                  total={session.timer.totalSeconds}
                  phaseLabel={session.timer.isPaused ? "En pausa" : "Descanso"}
                />

                {session.autoFlow && (
                  <p className="text-xs text-canvas/70 mt-1">
                    {step.needsTransitionPrep
                      ? "Al terminar, 3s de preparación y continúa automáticamente."
                      : "El siguiente bloque iniciará automáticamente sin tocar pantalla."}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <button
                    type="button"
                    onClick={() => session.adjustTimerSeconds(-15)}
                    className="min-h-[48px] rounded-2xl bg-obsidian border border-obsidian-border hover:border-canvas/40 text-canvas font-telemetry font-bold text-sm cursor-pointer transition-colors"
                  >
                    -15s
                  </button>
                  <button
                    type="button"
                    onClick={session.togglePauseTimer}
                    className="min-h-[48px] rounded-2xl bg-obsidian border border-obsidian-border hover:border-canvas/40 text-canvas font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {session.timer.isPaused ? (
                      <>
                        <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Reanudar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4" aria-hidden="true" />
                        <span>Pausar</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => session.adjustTimerSeconds(15)}
                    className="min-h-[48px] rounded-2xl bg-obsidian border border-obsidian-border hover:border-canvas/40 text-canvas font-telemetry font-bold text-sm cursor-pointer transition-colors"
                  >
                    +15s
                  </button>
                </div>
              </div>

              <div className="md:col-span-6 flex flex-col justify-between mt-5 md:mt-0">
                <div className="p-3.5 rounded-2xl bg-obsidian border border-obsidian-border flex items-center gap-3.5 text-left">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white p-1 overflow-hidden shrink-0 flex items-center justify-center">
                    <ExerciseGif exercise={currentEx} compact className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-volt">
                      Siguiente ·{" "}
                      {currentEx.scheme === "ladder"
                        ? `Ronda ${step.roundNumber}/${step.totalRounds} · Peldaño ${(step.rungIndex ?? 0) + 1}`
                        : `Serie ${step.stepInExercise}/${step.totalStepsInExercise}`}
                    </div>
                    <div className="font-bold text-sm sm:text-base text-canvas truncate mt-0.5">
                      {currentEx.name}
                    </div>
                    <div className="font-telemetry text-xs text-canvas/75 mt-0.5">
                      {step.targetLabel}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={session.skipRest}
                  className="w-full min-h-[54px] mt-4 rounded-2xl bg-volt hover:bg-volt-hover text-obsidian font-extrabold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Saltar descanso</span>
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col md:grid md:grid-cols-12 md:gap-6 md:items-center justify-between">
              <div className="md:col-span-6">
                <WorkoutMediaStage
                  exercise={currentEx}
                  block={step.block}
                  heightClass="min-h-48 sm:min-h-56 md:min-h-80"
                />
              </div>

              <div className="md:col-span-6 flex flex-col justify-between mt-4 md:mt-0">
                <div className="text-center md:text-left">
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
                    {blockBadge ? (
                      <span
                        className={`font-telemetry text-xs font-bold px-3 py-1 rounded-full border ${blockBadge.className}`}
                      >
                        {blockBadge.label}
                      </span>
                    ) : (
                      <span className="font-telemetry text-xs font-bold px-3 py-1 rounded-full bg-obsidian border border-obsidian-border text-volt">
                        {currentEx.scheme === "ladder"
                          ? `Escalera · Peldaño ${(step.rungIndex ?? 0) + 1}/${currentEx.ladderRungs?.length ?? 3}`
                          : `Serie ${step.stepInExercise} de ${step.totalStepsInExercise}`}
                      </span>
                    )}
                    <span className="text-xs font-medium text-canvas/70">
                      {MUSCLE_LABELS[currentEx.muscle] ?? currentEx.muscle}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-extrabold text-canvas leading-tight">
                    {currentEx.name}
                  </h1>
                  <div className="font-telemetry text-lg font-bold text-volt mt-1">
                    {step.targetLabel}
                  </div>

                  <div className="md:flex md:justify-start">
                    <LadderRungsBar step={step} />
                  </div>

                  {isWorkRunning && (
                    <div className="mt-3 p-3.5 rounded-2xl bg-obsidian border border-volt/40 flex items-center justify-between gap-3">
                      <TimerRing
                        size="sm"
                        remaining={session.timer.remainingSeconds}
                        total={session.timer.totalSeconds}
                        phaseLabel="Activo"
                      />
                      <div className="flex-1 text-left min-w-0">
                        <div className="text-xs font-bold text-volt">
                          {session.timer.isPaused
                            ? "Cronómetro en pausa"
                            : session.autoFlow
                              ? "Avance automático activo"
                              : "Ejecución en curso"}
                        </div>
                        <p className="text-xs text-canvas/70 mt-0.5">
                          {session.autoFlow
                            ? "Al llegar a 0s pasará solo al descanso."
                            : "Completa el tiempo objetivo."}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          <button
                            type="button"
                            onClick={session.togglePauseTimer}
                            className="min-h-[38px] px-3 rounded-xl bg-obsidian-card border border-obsidian-border text-canvas text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {session.timer.isPaused ? (
                              <>
                                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                                <span>Seguir</span>
                              </>
                            ) : (
                              <>
                                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Pausar</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => session.adjustTimerSeconds(10)}
                            className="min-h-[38px] px-3 rounded-xl bg-obsidian-card border border-obsidian-border text-canvas font-telemetry text-xs font-bold cursor-pointer"
                          >
                            +10s
                          </button>
                          <button
                            type="button"
                            onClick={session.resetActiveTimer}
                            aria-label="Reiniciar bloque"
                            className="min-h-[38px] px-2.5 rounded-xl bg-obsidian-card border border-obsidian-border text-canvas/80 text-xs font-bold inline-flex items-center cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 text-left mt-3">
                    <div className="p-3 rounded-xl bg-obsidian border border-obsidian-border text-xs text-canvas/85 flex items-start gap-2">
                      <Home className="w-4 h-4 text-volt shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{currentEx.homePropTip}</span>
                    </div>
                    {currentEx.injuryWarning && (
                      <div className="p-3 rounded-xl bg-caution/20 border border-caution-border/50 text-xs text-amber-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{currentEx.injuryWarning}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {!isWorkRunning && (
                    <button
                      type="button"
                      onClick={session.startWorkManually}
                      className="w-full min-h-[50px] rounded-2xl bg-obsidian border-2 border-volt text-volt hover:bg-volt/10 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Timer className="w-4 h-4" aria-hidden="true" />
                      <span>Iniciar temporizador ({step.workSeconds}s)</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2.5">
                    {canGoBack && (
                      <button
                        type="button"
                        onClick={session.goToPreviousStep}
                        aria-label="Volver al bloque anterior"
                        className="min-w-[54px] min-h-[54px] rounded-2xl bg-obsidian border border-obsidian-border hover:border-canvas/40 text-canvas flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Undo2 className="w-5 h-5" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={session.completeCurrentStep}
                      className={`flex-1 min-h-[54px] rounded-2xl font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        isWorkRunning && session.autoFlow
                          ? "bg-obsidian border border-obsidian-border hover:border-volt text-canvas"
                          : "bg-volt hover:bg-volt-hover text-obsidian shadow-lg"
                      }`}
                    >
                      <Check className="w-5 h-5" aria-hidden="true" />
                      <span>
                        {isWorkRunning && session.autoFlow
                          ? "Terminé antes · Ir al descanso"
                          : "Bloque completado"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
