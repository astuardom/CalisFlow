import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Droplets,
  Flame,
  HeartPulse,
  Play,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { EQUIPMENT_OPTIONS, GOAL_OPTIONS, INJURY_OPTIONS } from "../../data/onboardingOptions";
import {
  calculateProgramProgress,
  calculateProteinTargetGrams,
  calculateWeeklyMuscleBalance,
  generateCoachInsights,
  type CoachInsight,
} from "../../domain/dashboardAnalytics";
import { formatLiters, type HydrationSummary } from "../../domain/hydration";
import { toLocalIsoDate } from "../../domain/progressRules";
import { getSkillProgressSummary } from "../../domain/skillTrees";
import type {
  AppView,
  BiometricsResult,
  UserProfile,
  WorkoutDay,
  WorkoutProgress,
} from "../../domain/types";
import { downloadCalendarIcs } from "../../services/calendarExport";

interface OverviewViewProps {
  profile: UserProfile;
  biometrics: BiometricsResult;
  progress: WorkoutProgress;
  hydrationSummary: HydrationSummary;
  weeklyPlan: WorkoutDay[];
  selectedWeek: number;
  selectedDayIndex: number;
  isCloudSignedIn: boolean;
  onOpenAuth: (tab: "signup" | "login") => void;
  onSelectDayAndOpenPlan: (dayIdx: number) => void;
  onStartWorkout: (dayIdx: number) => void;
  onMarkNextWater: () => void;
  onNavigate: (view: AppView) => void;
  onOpenProfile: (step?: number) => void;
  onNotify: (message: string) => void;
}

function HydrationMiniRing({ percent }: { percent: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.max(0, Math.min(100, percent)) / 100);

  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#0284C7"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 280ms ease-out" }}
        />
      </svg>
      <span className="absolute font-telemetry text-xs font-extrabold text-ink">{percent}%</span>
    </div>
  );
}

function InsightToneStyles(tone: CoachInsight["tone"]) {
  switch (tone) {
    case "water":
      return {
        box: "bg-sky-50 border-sky-200 text-sky-950",
        icon: <Droplets className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case "recovery":
      return {
        box: "bg-recovery-soft border-recovery-border text-recovery",
        icon: <HeartPulse className="w-4 h-4 text-recovery shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case "caution":
      return {
        box: "bg-caution-soft border-caution-border text-caution",
        icon: <AlertTriangle className="w-4 h-4 text-caution shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case "success":
      return {
        box: "bg-recovery-soft border-recovery-border text-recovery",
        icon: <CheckCircle2 className="w-4 h-4 text-recovery shrink-0 mt-0.5" aria-hidden="true" />,
      };
    case "info":
    default:
      return {
        box: "bg-kinetic-soft border-kinetic-border text-ink",
        icon: <Sparkles className="w-4 h-4 text-kinetic shrink-0 mt-0.5" aria-hidden="true" />,
      };
  }
}

export function OverviewView({
  profile,
  biometrics,
  progress,
  hydrationSummary,
  weeklyPlan,
  selectedWeek,
  selectedDayIndex,
  isCloudSignedIn,
  onOpenAuth,
  onSelectDayAndOpenPlan,
  onStartWorkout,
  onMarkNextWater,
  onNavigate,
  onOpenProfile,
  onNotify,
}: OverviewViewProps) {
  const [cloudBannerDismissed, setCloudBannerDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("calisflow_cloud_nudge_dismissed_v1") === "1";
    } catch {
      return false;
    }
  });

  const dismissCloudNudge = () => {
    setCloudBannerDismissed(true);
    try {
      window.localStorage.setItem("calisflow_cloud_nudge_dismissed_v1", "1");
    } catch {
      // Ignore storage errors
    }
  };
  const activeDay = weeklyPlan[selectedDayIndex] ?? weeklyPlan[0];
  const activeDayCompleted = activeDay
    ? progress.completedSessions.includes(`W${selectedWeek}-D${activeDay.dayNumber}`)
    : false;

  const proteinGrams = useMemo(() => calculateProteinTargetGrams(profile), [profile]);
  const programStats = useMemo(
    () => calculateProgramProgress(profile.daysPerWeek, progress.completedSessions),
    [profile.daysPerWeek, progress.completedSessions]
  );
  const muscleBalance = useMemo(() => calculateWeeklyMuscleBalance(weeklyPlan), [weeklyPlan]);
  const skillSummary = useMemo(
    () => getSkillProgressSummary(progress.unlockedSkillIds),
    [progress.unlockedSkillIds]
  );
  const insights = useMemo(
    () =>
      generateCoachInsights({
        profile,
        biometrics,
        progress,
        hydrationSummary,
        activeDayCompleted,
      }),
    [activeDayCompleted, biometrics, hydrationSummary, profile, progress]
  );

  const last28Days = useMemo(() => {
    const trainedSet = new Set(progress.sessionDates);
    const today = new Date();
    const todayIso = toLocalIsoDate(today);
    return Array.from({ length: 28 }, (_, idx) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (27 - idx));
      const iso = toLocalIsoDate(d);
      return { iso, dayNum: d.getDate(), trained: trainedSet.has(iso), isToday: iso === todayIso };
    });
  }, [progress.sessionDates]);

  const goalLabel = GOAL_OPTIONS.find((g) => g.id === profile.goal)?.title ?? "Calistenia en casa";
  const equipmentLabels = profile.equipment.map(
    (id) => EQUIPMENT_OPTIONS.find((e) => e.id === id)?.label ?? id
  );
  const injuryLabels = profile.injuries
    .filter((id) => id !== "none")
    .map((id) => INJURY_OPTIONS.find((i) => i.id === id)?.label ?? id);

  const styleLabel =
    profile.trainingStyle === "hybrid"
      ? "Híbrido (Escalera + Clásico)"
      : profile.trainingStyle === "ladder"
        ? "Escalera (Ladder)"
        : "Series clásicas";

  const weightDelta = Number((profile.targetWeight - profile.weight).toFixed(1));

  return (
    <div className="animate-view-enter pb-24 md:pb-8 space-y-6">
      {/* Encabezado de bienvenida contextual */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-ink-muted">
            Resumen diario · {goalLabel}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink leading-tight mt-0.5">
            {profile.displayName
              ? `Hola, ${profile.displayName}`
              : "Tu panel de calistenia en casa"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              downloadCalendarIcs(profile);
              onNotify("Calendario de entrenamiento (.ics) descargado.");
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-surface border border-border-subtle hover:border-ink text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
            <span>Calendario .ics</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenProfile(1)}
            className="min-h-[40px] px-3.5 rounded-xl bg-surface border border-border-subtle hover:border-ink text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            <span>Editar perfil</span>
          </button>
        </div>
      </div>

      {/* Invitación suave para guardar progreso en la nube (solo si no tiene cuenta) */}
      {!isCloudSignedIn && !cloudBannerDismissed && (
        <div className="rounded-2xl bg-surface border border-border-subtle px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-kinetic-soft border border-kinetic-border text-kinetic flex items-center justify-center shrink-0">
              <Cloud className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-ink">
                Tu progreso solo está guardado en este dispositivo
              </div>
              <div className="text-xs text-ink-muted">
                Crea una cuenta gratis en 15 segundos para respaldar tu plan, agua y rachas en la nube.
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth("signup")}
              className="min-h-[38px] px-3.5 rounded-xl bg-ink hover:bg-obsidian-card text-volt font-bold text-xs cursor-pointer transition-colors"
            >
              Crear cuenta gratis
            </button>
            <button
              type="button"
              onClick={dismissCloudNudge}
              aria-label="Ocultar aviso de cuenta"
              className="min-w-[36px] min-h-[36px] rounded-xl bg-canvas hover:bg-surface-muted text-ink-muted flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* BLOQUE 1: Pulso de hoy (3 tarjetas clave arriba del pliegue) */}
      <section aria-label="Resumen de hoy" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 1. Entrenamiento de hoy */}
        <div className="lg:col-span-6 bg-obsidian text-canvas rounded-3xl p-5 sm:p-6 border border-obsidian-border flex flex-col justify-between gap-5 shadow-md">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-telemetry text-xs font-bold px-2.5 py-1 rounded-lg bg-obsidian-card text-volt border border-obsidian-border">
                Semana {selectedWeek} · Día {activeDay?.dayNumber ?? 1}
              </span>
              <span className="text-xs font-semibold text-canvas/75 inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-volt" aria-hidden="true" />
                {styleLabel}
              </span>
            </div>

            <h2 className="text-2xl font-extrabold text-canvas leading-tight">
              {activeDay?.title ?? "Tu sesión en casa"}
            </h2>
            <p className="text-sm text-canvas/75 mt-1">{activeDay?.focus}</p>

            <div className="flex flex-wrap items-center gap-3 mt-3 text-xs font-telemetry text-canvas/80">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-volt" aria-hidden="true" />~
                {activeDay?.estimatedMinutes ?? profile.sessionMinutes} min
              </span>
              <span>·</span>
              <span>{activeDay?.exercises.length ?? 0} ejercicios</span>
              {activeDayCompleted && (
                <>
                  <span>·</span>
                  <span className="text-volt font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Hecho hoy
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              disabled={!activeDay || activeDay.exercises.length === 0}
              onClick={() => onStartWorkout(selectedDayIndex)}
              className="flex-1 min-h-[48px] px-5 rounded-2xl bg-volt hover:bg-volt-hover disabled:opacity-50 text-obsidian font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{activeDayCompleted ? "Repetir sesión" : "Iniciar entrenamiento"}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="min-h-[48px] px-4 rounded-2xl bg-obsidian-card hover:bg-obsidian border border-obsidian-border text-canvas font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>Ver rutina</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 2. Hidratación de hoy */}
        <div className="lg:col-span-3 bg-surface rounded-3xl p-5 border border-border-subtle flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-600" aria-hidden="true" />
                Hidratación hoy
              </span>
              <button
                type="button"
                onClick={() => onNavigate("hydration")}
                className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
              >
                Horario
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <HydrationMiniRing percent={hydrationSummary.percent} />
              <div className="min-w-0">
                <div className="font-telemetry text-lg font-extrabold text-ink leading-tight">
                  {(hydrationSummary.consumedMl / 1000).toFixed(1)} /{" "}
                  {formatLiters(hydrationSummary.dailyGoalMl)}
                </div>
                <div className="text-xs text-ink-muted mt-1">
                  {hydrationSummary.dueSlot ? (
                    <span className="font-semibold text-sky-800">
                      Ahora ({hydrationSummary.dueSlot.timeLabel}): {hydrationSummary.dueSlot.amountMl} cc
                    </span>
                  ) : hydrationSummary.nextSlot ? (
                    <span>
                      Próxima: {hydrationSummary.nextSlot.timeLabel} ({hydrationSummary.nextSlot.amountMl} cc)
                    </span>
                  ) : (
                    <span className="text-recovery font-semibold">¡Meta cumplida!</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onMarkNextWater}
            className="w-full min-h-[44px] px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Registrar +{hydrationSummary.nextSlot?.amountMl ?? 300} cc</span>
          </button>
        </div>

        {/* 3. Recuperación y nutrición */}
        <div className="lg:col-span-3 bg-surface rounded-3xl p-5 border border-border-subtle flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-ink mb-2">
              <span className="inline-flex items-center gap-1.5">
                <HeartPulse className="w-4 h-4 text-recovery" aria-hidden="true" />
                Recuperación
              </span>
              <span className="font-telemetry text-sm text-recovery">{biometrics.recovery}%</span>
            </div>
            <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
              <div
                className="h-full bg-recovery rounded-full"
                style={{ width: `${biometrics.recovery}%` }}
              />
            </div>
            <div className="text-[11px] text-ink-muted mt-1.5">
              Descanso calibrado: <strong className="font-telemetry text-ink">{biometrics.recommendedRest}s</strong>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
            <div className="rounded-xl bg-canvas p-2.5">
              <div className="text-[11px] text-ink-muted font-medium">Calorías</div>
              <div className="font-telemetry text-sm font-extrabold text-ink mt-0.5">
                {biometrics.calories}
              </div>
              <div className="text-[10px] text-ink-muted">kcal / día</div>
            </div>
            <div className="rounded-xl bg-canvas p-2.5">
              <div className="text-[11px] text-ink-muted font-medium">Proteína</div>
              <div className="font-telemetry text-sm font-extrabold text-ink mt-0.5">
                ~{proteinGrams} g
              </div>
              <div className="text-[10px] text-ink-muted">IMC {biometrics.bmi}</div>
            </div>
          </div>
        </div>
      </section>

      {/* BLOQUE 2: Avance de 4 semanas + Insights del entrenador */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-ink">Progreso del programa (4 semanas)</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {programStats.completedCount} de {programStats.totalProgramSessions} sesiones
                completadas en total
              </p>
            </div>
            <span className="font-telemetry text-lg font-extrabold text-kinetic">
              {programStats.percent}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Progreso total del programa de 4 semanas"
            aria-valuenow={programStats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 rounded-full bg-surface-muted overflow-hidden"
          >
            <div
              className="h-full bg-kinetic rounded-full transition-all duration-300"
              style={{ width: `${programStats.percent}%` }}
            />
          </div>

          {/* Mapa interactivo de la semana actual */}
          <div>
            <div className="text-xs font-bold text-ink mb-2">
              Semana {selectedWeek} · toca un día para ver su rutina
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {weeklyPlan.map((day, idx) => {
                const done = progress.completedSessions.includes(
                  `W${selectedWeek}-D${day.dayNumber}`
                );
                const isSelected = idx === selectedDayIndex;
                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    onClick={() => onSelectDayAndOpenPlan(idx)}
                    className={`p-3 rounded-2xl border text-left cursor-pointer transition-colors ${
                      done
                        ? "bg-recovery-soft border-recovery-border"
                        : isSelected
                          ? "bg-kinetic-soft border-kinetic"
                          : "bg-canvas border-border-subtle hover:border-ink/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-bold text-ink">
                      <span className="font-telemetry">Día {day.dayNumber}</span>
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-recovery" aria-hidden="true" />}
                    </div>
                    <div className="text-[11px] text-ink-muted truncate mt-1">{day.title}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Métricas de constancia */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-border-subtle">
            <div className="rounded-xl bg-canvas p-3">
              <div className="text-[11px] text-ink-muted flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" /> Racha
              </div>
              <div className="font-telemetry text-base font-extrabold text-ink mt-0.5">
                {progress.streak} días
              </div>
            </div>
            <div className="rounded-xl bg-canvas p-3">
              <div className="text-[11px] text-ink-muted flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-recovery" aria-hidden="true" /> Mejor
              </div>
              <div className="font-telemetry text-base font-extrabold text-ink mt-0.5">
                {progress.bestStreak} días
              </div>
            </div>
            <div className="rounded-xl bg-canvas p-3">
              <div className="text-[11px] text-ink-muted flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-ink" aria-hidden="true" /> Acumulado
              </div>
              <div className="font-telemetry text-base font-extrabold text-ink mt-0.5">
                {progress.totalMinutesTrained} min
              </div>
            </div>
            <div className="rounded-xl bg-canvas p-3">
              <div className="text-[11px] text-ink-muted flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" /> RPE
              </div>
              <div className="font-telemetry text-base font-extrabold text-ink mt-0.5">
                {progress.intensityOffset > 0
                  ? `+${progress.intensityOffset}`
                  : progress.intensityOffset}
              </div>
            </div>
          </div>
        </div>

        {/* Insights automáticos del entrenador */}
        <div className="lg:col-span-5 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-3.5">
          <div>
            <h2 className="text-base font-extrabold text-ink">Insights de tu entrenador</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Recomendaciones en tiempo real según tu recuperación, agua y plan actual.
            </p>
          </div>

          <div className="space-y-2.5">
            {insights.map((insight) => {
              const style = InsightToneStyles(insight.tone);
              return (
                <div
                  key={insight.id}
                  className={`p-3.5 rounded-2xl border flex items-start gap-2.5 ${style.box}`}
                >
                  {style.icon}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold leading-snug">{insight.title}</div>
                    <p className="text-xs opacity-85 mt-0.5 leading-relaxed">{insight.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BLOQUE 3: Gráficos informativos (Balance muscular + Constancia 28 días y Peso) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-extrabold text-ink">Balance muscular semanal</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Distribución de series y bloques por patrón en la semana {selectedWeek}.
              </p>
            </div>
            <BarChart3 className="w-5 h-5 text-ink-muted shrink-0" aria-hidden="true" />
          </div>

          <div className="space-y-3">
            {muscleBalance.map((item) => (
              <div key={item.key}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-ink">{item.label}</span>
                  <span className="font-telemetry font-bold text-ink-muted">
                    {item.sets} series
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.sets > 0 ? "bg-obsidian" : "bg-transparent"
                    }`}
                    style={{ width: `${item.sets > 0 ? Math.max(8, item.percent) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-extrabold text-ink">Constancia (últimos 28 días)</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Días con entrenamiento completado en casa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("progress")}
                className="text-xs font-bold text-kinetic hover:underline cursor-pointer"
              >
                Ver detalle
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {last28Days.map((day) => (
                <div
                  key={day.iso}
                  title={day.trained ? `${day.iso} · Entrenado` : day.iso}
                  className={`h-8 rounded-lg flex items-center justify-center font-telemetry text-[11px] font-bold border ${
                    day.trained
                      ? "bg-obsidian text-volt border-obsidian"
                      : day.isToday
                        ? "bg-kinetic-soft text-kinetic border-kinetic"
                        : "bg-canvas text-ink-muted border-border-subtle"
                  }`}
                >
                  {day.dayNum}
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-canvas border border-border-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Scale className="w-4 h-4 text-kinetic shrink-0" aria-hidden="true" />
              <div className="text-xs">
                <span className="font-bold text-ink">Peso actual: {profile.weight} kg</span>
                <span className="text-ink-muted"> · Meta: {profile.targetWeight} kg</span>
                <div className="text-[11px] text-ink-muted">
                  {weightDelta === 0
                    ? "¡Estás en tu peso objetivo!"
                    : `Diferencia hacia tu meta: ${weightDelta > 0 ? "+" : ""}${weightDelta} kg`}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("progress")}
              className="min-h-[36px] px-3 rounded-xl bg-surface border border-border-subtle hover:border-ink text-xs font-bold text-ink cursor-pointer"
            >
              Registrar peso
            </button>
          </div>
        </div>
      </section>

      {/* BLOQUE 4: Ficha rápida del hogar y accesos directos */}
      <section className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-ink">
              <ShieldCheck className="w-4 h-4 text-recovery" aria-hidden="true" />
              <span>Entorno en casa configurado · IMC {biometrics.bmi} ({biometrics.bmiCategory})</span>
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
              {injuryLabels.map((label) => (
                <span
                  key={label}
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-caution-soft border border-caution-border text-caution"
                >
                  Cuidando: {label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("skills")}
              className="min-h-[42px] px-3.5 rounded-xl bg-obsidian text-volt hover:bg-obsidian-card text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Habilidades ({skillSummary.unlockedCount}/{skillSummary.totalCount})
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="min-h-[42px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-xs font-bold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
              <span>Mi Plan</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("library")}
              className="min-h-[42px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-xs font-bold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-ink" aria-hidden="true" />
              <span>Biblioteca</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("hydration")}
              className="min-h-[42px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-xs font-bold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Droplets className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              <span>Agua</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
