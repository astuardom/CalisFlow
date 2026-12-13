import {
  AlertTriangle,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  HeartPulse,
  Home,
  Mic,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  WifiOff,
  Zap,
} from "lucide-react";
import { ExerciseGif } from "../../components/ui/ExerciseGif";
import { MUSCLE_LABELS } from "../../data/constants";
import { EQUIPMENT_OPTIONS, TRAINING_STYLE_OPTIONS } from "../../data/onboardingOptions";
import { formatLiters, type HydrationSummary } from "../../domain/hydration";
import type {
  BiometricsResult,
  CatalogSource,
  CatalogStatus,
  Exercise,
  TrainingStyle,
  UserProfile,
  WorkoutDay,
  WorkoutProgress,
} from "../../domain/types";

interface DashboardViewProps {
  profile: UserProfile;
  biometrics: BiometricsResult;
  progress: WorkoutProgress;
  hydrationSummary: HydrationSummary;
  hydrationNotificationsEnabled: boolean;
  weeklyPlan: WorkoutDay[];
  selectedWeek: number;
  selectedDayIndex: number;
  catalogStatus: CatalogStatus;
  catalogSource: CatalogSource;
  onSelectWeek: (week: number) => void;
  onSelectDay: (index: number) => void;
  onStartWorkout: (dayIdx: number) => void;
  onOpenExerciseDetail: (exercise: Exercise) => void;
  onRequestSwap: (dayIdx: number, slotIdx: number, exercise: Exercise) => void;
  onAdjustExerciseDifficulty: (
    dayIdx: number,
    slotIdx: number,
    exercise: Exercise,
    direction: "easier" | "harder"
  ) => void;
  onEditProfileStep: (step: number) => void;
  onChangeTrainingStyle: (style: TrainingStyle) => void;
  onToggleAutoFlow: () => void;
  onToggleVoice: () => void;
  onToggleWarmup: () => void;
  onToggleCooldown: () => void;
  onResetIntensity: () => void;
  onMarkNextWater: () => void;
  onOpenHydration: () => void;
  onReloadCatalog: () => void;
}

export function DashboardView({
  profile,
  biometrics,
  progress,
  hydrationSummary,
  hydrationNotificationsEnabled,
  weeklyPlan,
  selectedWeek,
  selectedDayIndex,
  catalogStatus,
  catalogSource,
  onSelectWeek,
  onSelectDay,
  onStartWorkout,
  onOpenExerciseDetail,
  onRequestSwap,
  onAdjustExerciseDifficulty,
  onEditProfileStep,
  onChangeTrainingStyle,
  onToggleAutoFlow,
  onToggleVoice,
  onToggleWarmup,
  onToggleCooldown,
  onResetIntensity,
  onMarkNextWater,
  onOpenHydration,
  onReloadCatalog,
}: DashboardViewProps) {
  const activeDay = weeklyPlan[selectedDayIndex] ?? weeklyPlan[0];
  const weekCompletedCount = weeklyPlan.filter((day) =>
    progress.completedSessions.includes(`W${selectedWeek}-D${day.dayNumber}`)
  ).length;
  const activeDayCompleted = activeDay
    ? progress.completedSessions.includes(`W${selectedWeek}-D${activeDay.dayNumber}`)
    : false;

  const equipmentLabels = profile.equipment
    .map((id) => EQUIPMENT_OPTIONS.find((item) => item.id === id)?.label ?? id)
    .slice(0, 4);

  return (
    <div className="animate-view-enter pb-24 md:pb-8 space-y-6">
      {catalogSource === "fallback" && (
        <div
          role="status"
          className="rounded-2xl bg-caution-soft border border-caution-border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-caution"
        >
          <div className="flex items-center gap-2.5">
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Modo sin conexión: estás usando el catálogo base offline (puedes entrenar con
              normalidad).
            </span>
          </div>
          <button
            type="button"
            onClick={onReloadCatalog}
            className="min-h-[36px] px-3 rounded-xl bg-surface border border-caution-border text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-canvas transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna principal (izquierda): Sesión de hoy + ejercicios */}
        <section className="lg:col-span-8 space-y-5">
          {/* Tarjeta Hero de sesión activa visible above the fold */}
          <div className="bg-obsidian text-canvas rounded-3xl p-5 sm:p-6 border border-obsidian-border shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="font-telemetry text-xs font-bold px-2.5 py-1 rounded-lg bg-obsidian-card text-volt border border-obsidian-border">
                  Semana {selectedWeek} · Día {activeDay?.dayNumber ?? 1}
                </span>
                {activeDayCompleted && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-volt">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Completada
                  </span>
                )}
              </div>

              <div
                role="tablist"
                aria-label="Seleccionar semana"
                className="flex items-center gap-1 bg-obsidian-card p-1 rounded-xl border border-obsidian-border"
              >
                {[1, 2, 3, 4].map((week) => (
                  <button
                    key={week}
                    type="button"
                    role="tab"
                    aria-selected={selectedWeek === week}
                    onClick={() => onSelectWeek(week)}
                    className={`min-h-[36px] px-3 rounded-lg font-telemetry text-xs font-bold cursor-pointer transition-colors ${
                      selectedWeek === week
                        ? "bg-volt text-obsidian"
                        : "text-canvas/75 hover:text-canvas"
                    }`}
                  >
                    S{week}
                  </button>
                ))}
              </div>
            </div>

            {activeDay ? (
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-canvas leading-tight">
                    {activeDay.title}
                  </h1>
                  <p className="text-sm text-canvas/75 mt-1">{activeDay.focus}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-canvas/80 font-telemetry">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-volt" aria-hidden="true" />~
                      {activeDay.estimatedMinutes} min reales
                    </span>
                    <span>·</span>
                    <span>{activeDay.exercises.length} ejercicios</span>
                    <span>·</span>
                    <span>Descanso {activeDay.exercises[0]?.restSeconds ?? biometrics.recommendedRest}s</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={catalogStatus === "loading" || activeDay.exercises.length === 0}
                  onClick={() => onStartWorkout(selectedDayIndex)}
                  className="min-h-[52px] px-6 rounded-2xl bg-volt hover:bg-volt-hover disabled:opacity-50 text-obsidian font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>{activeDayCompleted ? "Repetir sesión guiada" : "Iniciar sesión guiada"}</span>
                </button>
              </div>
            ) : (
              <div className="py-4 text-sm text-canvas/75">Preparando tu rutina...</div>
            )}
          </div>

          {/* Selector de días */}
          <div className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-extrabold text-ink">
                Plan de la semana {selectedWeek}
              </h2>
              <span className="font-telemetry text-xs font-semibold text-ink-muted">
                {weekCompletedCount}/{weeklyPlan.length} completadas
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Días de la semana"
              className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-4"
            >
              {weeklyPlan.map((day, idx) => {
                const isDone = progress.completedSessions.includes(
                  `W${selectedWeek}-D${day.dayNumber}`
                );
                const isSelected = selectedDayIndex === idx;
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onSelectDay(idx)}
                    className={`min-h-[56px] shrink-0 px-4 py-2.5 rounded-2xl border-2 text-left cursor-pointer transition-colors ${
                      isSelected
                        ? "border-kinetic bg-kinetic-soft"
                        : "border-border-subtle bg-surface hover:border-ink/30"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                      <span className="font-telemetry">Día {day.dayNumber}</span>
                      {isDone && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-recovery"
                          aria-label="Completado"
                        />
                      )}
                    </div>
                    <div className="text-xs text-ink-muted truncate max-w-[140px] mt-0.5">
                      {day.title}
                    </div>
                  </button>
                );
              })}
            </div>

            {catalogStatus === "loading" ? (
              <div className="py-12 text-center text-sm text-ink-muted">
                Cargando catálogo de ejercicios sin máquinas...
              </div>
            ) : !activeDay || activeDay.exercises.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm font-semibold text-ink">
                  No encontramos ejercicios para la combinación actual.
                </p>
                <button
                  type="button"
                  onClick={onReloadCatalog}
                  className="min-h-[44px] px-4 rounded-xl bg-ink text-canvas text-sm font-bold cursor-pointer"
                >
                  Recargar catálogo
                </button>
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {activeDay.exercises.map((ex, idx) => (
                  <article key={`${ex.id}-${idx}`} className="py-4 first:pt-1 last:pb-1 flex items-start gap-3.5 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenExerciseDetail(ex)}
                      aria-label={`Ver técnica de ${ex.name}`}
                      className="relative w-16 h-16 sm:w-24 sm:h-24 shrink-0 rounded-2xl bg-white border border-border-subtle overflow-hidden cursor-pointer flex items-center justify-center hover:border-kinetic transition-colors"
                    >
                      <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-md bg-ink/85 text-canvas font-telemetry text-[11px] font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <ExerciseGif exercise={ex} compact className="w-full h-full object-contain" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <span className="inline-block text-xs font-semibold text-kinetic">
                        {MUSCLE_LABELS[ex.muscle] ?? ex.muscle}
                      </span>
                      <h3 className="mt-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenExerciseDetail(ex)}
                          className="text-left font-bold text-ink text-sm sm:text-base hover:text-kinetic cursor-pointer transition-colors"
                        >
                          {ex.name}
                        </button>
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                        {ex.scheme === "ladder" && ex.ladderRungs ? (
                          <span className="font-telemetry font-bold px-2.5 py-1.5 rounded-lg bg-ink text-volt inline-flex items-center gap-1.5">
                            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              Escalera {ex.ladderRungs.join("→")} · {ex.ladderRounds ?? 2} rondas
                            </span>
                          </span>
                        ) : (
                          <span className="font-telemetry font-bold px-2.5 py-1.5 rounded-lg bg-canvas border border-border-subtle text-ink">
                            {ex.sets} × {ex.repsLabel}
                          </span>
                        )}
                        <span className="font-telemetry text-ink-muted inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {ex.scheme === "ladder"
                            ? `${ex.rungRestSeconds ?? 15}s / ${ex.restSeconds}s`
                            : `${ex.restSeconds}s`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustExerciseDifficulty(selectedDayIndex, idx, ex, "easier")
                          }
                          aria-label={`Versión más fácil de ${ex.name}`}
                          className="min-h-[36px] px-2.5 rounded-lg bg-surface-muted hover:bg-recovery-soft text-ink hover:text-recovery font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Más fácil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAdjustExerciseDifficulty(selectedDayIndex, idx, ex, "harder")
                          }
                          aria-label={`Versión más difícil de ${ex.name}`}
                          className="min-h-[36px] px-2.5 rounded-lg bg-surface-muted hover:bg-kinetic-soft text-ink hover:text-kinetic font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Más difícil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestSwap(selectedDayIndex, idx, ex)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-surface-muted hover:bg-kinetic-soft text-ink hover:text-kinetic font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Cambiar</span>
                        </button>
                      </div>

                      <p className="text-xs text-recovery mt-2 flex items-start gap-1.5 leading-snug">
                        <Home className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{ex.homePropTip}</span>
                      </p>

                      {ex.injuryWarning && (
                        <p className="text-xs text-caution mt-1.5 flex items-start gap-1.5 leading-snug">
                          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{ex.injuryWarning}</span>
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Columna secundaria (derecha): Hidratación, Telemetría y ajustes rápidos */}
        <aside className="lg:col-span-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
          {/* Widget rápido de hidratación dividida */}
          <div className="bg-surface rounded-3xl p-5 border border-border-subtle space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-ink flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-600" aria-hidden="true" />
                <span>Agua hoy</span>
              </h2>
              <button
                type="button"
                onClick={onOpenHydration}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-bold text-sky-700 hover:bg-sky-50 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{hydrationNotificationsEnabled ? "Horario" : "Activar avisos"}</span>
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-telemetry font-bold text-base text-ink">
                  {hydrationSummary.consumedMl} / {hydrationSummary.dailyGoalMl} cc
                </span>
                <span className="font-telemetry font-bold text-sky-700">
                  {hydrationSummary.percent}%
                </span>
              </div>
              <div className="mt-1.5 h-2.5 bg-surface-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-300"
                  style={{ width: `${hydrationSummary.percent}%` }}
                />
              </div>
              <div className="text-xs text-ink-muted mt-1.5">
                {hydrationSummary.dueSlot ? (
                  <span className="font-semibold text-sky-800">
                    Te toca ahora ({hydrationSummary.dueSlot.timeLabel}):{" "}
                    <span className="font-telemetry">{hydrationSummary.dueSlot.amountMl} cc</span>
                  </span>
                ) : hydrationSummary.nextSlot ? (
                  <span>
                    Próxima toma:{" "}
                    <strong className="font-telemetry text-ink">
                      {hydrationSummary.nextSlot.timeLabel} · {hydrationSummary.nextSlot.amountMl} cc
                    </strong>
                  </span>
                ) : (
                  <span className="font-semibold text-recovery">
                    ¡Completaste los {formatLiters(hydrationSummary.dailyGoalMl)} de hoy!
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onMarkNextWater}
                className="min-h-[42px] px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>+{hydrationSummary.nextSlot?.amountMl ?? 300} cc</span>
              </button>
              <button
                type="button"
                onClick={onOpenHydration}
                className="min-h-[42px] px-3 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-ink text-xs font-bold cursor-pointer transition-colors"
              >
                Ver {hydrationSummary.totalSlots} tomas
              </button>
            </div>
          </div>

          <div className="bg-surface rounded-3xl p-5 border border-border-subtle space-y-4">
            <h2 className="text-base font-extrabold text-ink">Tu estado y progreso</h2>

            <div className="p-3.5 rounded-2xl bg-canvas border border-border-subtle">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5 text-recovery" aria-hidden="true" />
                  Índice de recuperación
                </span>
                <span className="font-telemetry font-bold text-recovery text-sm">
                  {biometrics.recovery}%
                </span>
              </div>
              <div className="mt-2 h-2 bg-surface-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-recovery rounded-full"
                  style={{ width: `${biometrics.recovery}%` }}
                />
              </div>
              <div className="text-xs text-ink-muted mt-1.5">
                Descanso sugerido: <strong className="font-telemetry text-ink">{biometrics.recommendedRest}s</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-canvas border border-border-subtle">
                <div className="text-xs font-semibold text-ink-muted">Racha real</div>
                <div className="font-telemetry text-xl font-bold text-ink mt-1 inline-flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-kinetic" aria-hidden="true" />
                  <span>{progress.streak} d</span>
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  {progress.completedSessions.length} sesiones totales
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-canvas border border-border-subtle">
                <div className="text-xs font-semibold text-ink-muted">Meta calórica</div>
                <div className="font-telemetry text-xl font-bold text-ink mt-1">
                  {biometrics.calories}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">
                  kcal · IMC {biometrics.bmi}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface rounded-3xl p-5 border border-border-subtle space-y-3.5">
            <h2 className="text-base font-extrabold text-ink">Modo de entrenamiento</h2>

            <div className="grid grid-cols-3 gap-1.5 bg-canvas p-1 rounded-2xl border border-border-subtle">
              {TRAINING_STYLE_OPTIONS.map((style) => {
                const selected = profile.trainingStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onChangeTrainingStyle(style.id)}
                    className={`min-h-[40px] px-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      selected
                        ? "bg-ink text-volt shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {style.id === "ladder" ? "Escalera" : style.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={profile.autoFlow}
              onClick={onToggleAutoFlow}
              className="w-full p-3 rounded-2xl bg-canvas border border-border-subtle flex items-center justify-between gap-3 text-left cursor-pointer hover:border-ink/40 transition-colors"
            >
              <div className="flex items-start gap-2">
                <Zap
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    profile.autoFlow ? "text-kinetic" : "text-ink-muted"
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-ink">Manos libres automático</div>
                  <div className="text-[11px] text-ink-muted">
                    Avanza entre comienzo, ejercicio y descanso sin tocar pantalla.
                  </div>
                </div>
              </div>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  profile.autoFlow ? "bg-kinetic justify-end" : "bg-surface-muted justify-start"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={profile.voiceEnabled}
              onClick={onToggleVoice}
              className="w-full p-3 rounded-2xl bg-canvas border border-border-subtle flex items-center justify-between gap-3 text-left cursor-pointer hover:border-ink/40 transition-colors"
            >
              <div className="flex items-start gap-2">
                <Mic
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    profile.voiceEnabled ? "text-kinetic" : "text-ink-muted"
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-bold text-ink">Guía por voz en español</div>
                  <div className="text-[11px] text-ink-muted">
                    Anuncia ejercicios, peldaños y descansos en voz alta.
                  </div>
                </div>
              </div>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  profile.voiceEnabled ? "bg-kinetic justify-end" : "bg-surface-muted justify-start"
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={profile.includeWarmup}
                onClick={onToggleWarmup}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  profile.includeWarmup
                    ? "bg-recovery-soft border-recovery-border text-recovery"
                    : "bg-canvas border-border-subtle text-ink-muted"
                }`}
              >
                Calentamiento 3m
              </button>
              <button
                type="button"
                aria-pressed={profile.includeCooldown}
                onClick={onToggleCooldown}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                  profile.includeCooldown
                    ? "bg-recovery-soft border-recovery-border text-recovery"
                    : "bg-canvas border-border-subtle text-ink-muted"
                }`}
              >
                Estiramiento 2m
              </button>
            </div>

            {progress.intensityOffset !== 0 && (
              <div className="p-3 rounded-xl bg-kinetic-soft border border-kinetic-border flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
                  Calibración RPE: {progress.intensityOffset > 0 ? "+" : ""}
                  {progress.intensityOffset}
                </span>
                <button
                  type="button"
                  onClick={onResetIntensity}
                  className="font-bold text-kinetic hover:underline cursor-pointer"
                >
                  Restablecer
                </button>
              </div>
            )}
          </div>

          <div className="bg-surface rounded-3xl p-5 border border-border-subtle space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-ink">Tu hogar configurado</h2>
              <button
                type="button"
                onClick={() => onEditProfileStep(6)}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-kinetic hover:bg-kinetic-soft inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Editar</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {equipmentLabels.map((label) => (
                <span
                  key={label}
                  className="text-xs font-medium px-2.5 py-1 rounded-lg bg-canvas border border-border-subtle text-ink"
                >
                  {label}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onEditProfileStep(5)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-subtle hover:bg-canvas text-left text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer transition-colors"
            >
              {profile.injuries.includes("none")
                ? "Sin molestias registradas · Actualizar zonas a cuidar"
                : `Protección activa (${profile.injuries.length}) · Editar molestias`}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
