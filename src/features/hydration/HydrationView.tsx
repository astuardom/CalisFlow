import {
  Bell,
  BellOff,
  BellRing,
  CalendarPlus,
  Check,
  Clock,
  Droplets,
  Plus,
  Sparkles,
} from "lucide-react";
import {
  calculateRecommendedWater,
  formatLiters,
  HYDRATION_GOAL_PRESETS,
  HYDRATION_SERVING_PRESETS,
  type HydrationSummary,
} from "../../domain/hydration";
import type { HydrationSettings, UserProfile } from "../../domain/types";
import { downloadHydrationIcs } from "../../services/calendarExport";
import type { NotificationPermissionState } from "../../services/notifications";

interface HydrationViewProps {
  profile: UserProfile;
  settings: HydrationSettings;
  summary: HydrationSummary;
  permission: NotificationPermissionState;
  onUpdateSettings: (patch: Partial<HydrationSettings>) => void;
  onToggleSlot: (slotId: string) => void;
  onMarkNextDone: () => void;
  onAddExtraWater: (deltaMl: number) => void;
  onEnableNotifications: () => Promise<NotificationPermissionState>;
  onSendTestNotification: () => Promise<boolean>;
  onNotify: (message: string) => void;
}

const START_HOURS = [6, 7, 8, 9, 10, 11];
const END_HOURS = [19, 20, 21, 22, 23];

export function HydrationView({
  profile,
  settings,
  summary,
  permission,
  onUpdateSettings,
  onToggleSlot,
  onMarkNextDone,
  onAddExtraWater,
  onEnableNotifications,
  onSendTestNotification,
  onNotify,
}: HydrationViewProps) {
  const recommended = calculateRecommendedWater(profile);
  const suggestedMl = recommended.dailyGoalMl;

  const handleToggleNotifications = async () => {
    if (settings.notificationsEnabled && permission === "granted") {
      onUpdateSettings({ notificationsEnabled: false });
      onNotify("Avisos de agua desactivados.");
      return;
    }

    const result = await onEnableNotifications();
    if (result === "granted") {
      onUpdateSettings({ notificationsEnabled: true });
      onNotify("Notificaciones de agua activadas.");
      await onSendTestNotification();
    } else if (result === "denied") {
      onNotify("Permiso bloqueado en el navegador. Habilita notificaciones en los ajustes del sitio.");
    } else {
      onNotify("Tu navegador no soporta notificaciones nativas; usarás avisos dentro de la app o el calendario .ics.");
    }
  };

  const handleTest = async () => {
    if (permission !== "granted") {
      const granted = await onEnableNotifications();
      if (granted !== "granted") {
        onNotify("Primero permite las notificaciones en el navegador para recibir la prueba.");
        return;
      }
    }
    const ok = await onSendTestNotification();
    onNotify(
      ok
        ? `Notificación de prueba enviada (${settings.servingMl} cc).`
        : "No se pudo mostrar la notificación del sistema en este navegador."
    );
  };

  return (
    <div className="animate-view-enter pb-24 md:pb-8 space-y-6">
      {/* Hero de Hidratación del día */}
      <section className="bg-obsidian text-canvas rounded-3xl p-5 sm:p-6 border border-obsidian-border shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 font-telemetry text-xs font-bold px-3 py-1 rounded-full bg-water-bright/15 border border-water-bright/35 text-water-bright">
              <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
              Plan de hidratación dividido
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-canvas leading-tight">
              <span className="font-telemetry text-water-bright">
                {(summary.consumedMl / 1000).toFixed(2)} L
              </span>{" "}
              <span className="text-canvas/60 text-lg sm:text-xl font-semibold">
                / {formatLiters(summary.dailyGoalMl)} hoy
              </span>
            </h1>
            <p className="text-sm text-canvas/75">
              {summary.remainingMl === 0
                ? "¡Meta diaria alcanzada! Excelente hidratación para tu recuperación."
                : summary.dueSlot
                  ? `Ahora te toca tomar ${summary.dueSlot.amountMl} cc (${summary.dueSlot.timeLabel}). Te faltan ${formatLiters(summary.remainingMl)}.`
                  : summary.nextSlot
                    ? `Próxima toma: ${summary.nextSlot.amountMl} cc a las ${summary.nextSlot.timeLabel}. Te faltan ${formatLiters(summary.remainingMl)}.`
                    : `Te faltan ${formatLiters(summary.remainingMl)} para completar tu día.`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onMarkNextDone}
              className="min-h-[52px] px-6 rounded-2xl bg-water-bright hover:opacity-90 text-obsidian font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>
                Tomé {summary.nextSlot?.amountMl ?? settings.servingMl} cc ahora
              </span>
            </button>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-telemetry text-canvas/75 mb-1.5">
            <span>
              {summary.completedCount} de {summary.totalSlots} tomas completadas
            </span>
            <span>{summary.percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Progreso diario de hidratación"
            aria-valuenow={summary.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 rounded-full bg-obsidian-card border border-obsidian-border overflow-hidden"
          >
            <div
              className="h-full bg-water-bright rounded-full transition-all duration-300"
              style={{ width: `${summary.percent}%` }}
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cronograma de tomas divididas (izquierda) */}
        <section className="lg:col-span-7 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-ink">
                Tus {summary.totalSlots} tomas de hoy
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {formatLiters(settings.dailyGoalMl)} divididos en vasos de {settings.servingMl} cc
                entre las {String(settings.startHour).padStart(2, "0")}:00 y{" "}
                {String(settings.endHour).padStart(2, "0")}:00.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onAddExtraWater(200);
                  onNotify("+200 cc extra registrados.");
                }}
                className="min-h-[38px] px-3 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-xs font-bold text-ink inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-water" aria-hidden="true" />
                <span>200 cc</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddExtraWater(500);
                  onNotify("+500 cc extra registrados.");
                }}
                className="min-h-[38px] px-3 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-xs font-bold text-ink inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-water" aria-hidden="true" />
                <span>500 cc</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {summary.slots.map((slot) => {
              const isDue = slot.status === "due";
              return (
                <button
                  key={slot.id}
                  type="button"
                  aria-pressed={slot.completed}
                  onClick={() => onToggleSlot(slot.id)}
                  className={`min-h-[64px] p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    slot.completed
                      ? "bg-recovery-soft border-recovery-border"
                      : isDue
                        ? "bg-water-soft border-water shadow-xs"
                        : "bg-canvas border-border-subtle hover:border-ink/30"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-telemetry text-xs font-bold ${
                        slot.completed
                          ? "bg-recovery text-white"
                          : isDue
                            ? "bg-water text-white"
                            : "bg-surface text-ink border border-border-subtle"
                      }`}
                    >
                      {slot.completed ? (
                        <Check className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Droplets className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="font-telemetry text-sm font-bold text-ink flex items-center gap-1.5">
                        <span>{slot.timeLabel}</span>
                        {isDue && (
                          <span className="text-[10px] font-sans font-extrabold px-1.5 py-0.5 rounded-md bg-water text-white">
                            AHORA
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-ink-muted mt-0.5">
                        Tomar <strong className="font-telemetry text-ink">{slot.amountMl} cc</strong>
                      </div>
                    </div>
                  </div>

                  <span className="text-xs font-bold shrink-0 text-ink-muted">
                    {slot.completed ? "Listo" : "Marcar"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Configuración y notificaciones (derecha) */}
        <aside className="lg:col-span-5 space-y-4">
          {/* Panel de notificaciones */}
          <div className="bg-surface rounded-3xl p-5 border border-border-subtle space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-ink flex items-center gap-1.5">
                  <BellRing className="w-4 h-4 text-kinetic" aria-hidden="true" />
                  <span>Notificaciones de agua</span>
                </h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  Te avisamos en cada hora programada:{" "}
                  <em>&ldquo;Tienes que tomar {settings.servingMl} cc de agua ahora&rdquo;</em>.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void handleToggleNotifications();
                }}
                className={`w-full min-h-[48px] px-4 rounded-2xl font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  settings.notificationsEnabled && permission === "granted"
                    ? "bg-recovery-soft border border-recovery-border text-recovery"
                    : "bg-kinetic hover:bg-kinetic-hover text-white"
                }`}
              >
                {settings.notificationsEnabled && permission === "granted" ? (
                  <>
                    <Bell className="w-4 h-4" aria-hidden="true" />
                    <span>Avisos automáticos activos (tocar para pausar)</span>
                  </>
                ) : settings.notificationsEnabled ? (
                  <>
                    <BellRing className="w-4 h-4" aria-hidden="true" />
                    <span>Avisos en app activos · Activar push del sistema</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-4 h-4" aria-hidden="true" />
                    <span>Activar notificaciones automáticas de agua</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void handleTest();
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-ink text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <BellRing className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
                  <span>Probar aviso ({settings.servingMl} cc)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadHydrationIcs(settings);
                    onNotify("Alarmas diarias de hidratación (.ics) descargadas.");
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-ink text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-water" aria-hidden="true" />
                  <span>Alarmas calendario (.ics)</span>
                </button>
              </div>
            </div>

            <p className="text-[11px] text-ink-muted leading-relaxed">
              Las notificaciones del navegador avisan mientras la app esté abierta o en segundo
              plano. Si usas iPhone o cierras el navegador por completo, descarga el archivo{" "}
              <strong>.ics</strong> para recibir alarmas nativas del sistema a cada hora.
            </p>
          </div>

          {/* Ajustes de litros, vaso y horario */}
          <div className="bg-surface rounded-3xl p-5 border border-border-subtle space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-ink">Personalizar tu división</h2>
              <button
                type="button"
                onClick={() => {
                  onUpdateSettings({ dailyGoalMl: suggestedMl, isCustomGoal: false });
                  onNotify(
                    `Meta calculada aplicada: ${formatLiters(suggestedMl)} según tus datos.`
                  );
                }}
                className="text-xs font-bold text-kinetic hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Calculado ({formatLiters(suggestedMl)})</span>
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-canvas border border-border-subtle text-xs text-ink-muted space-y-1">
              <div className="font-bold text-ink flex items-center justify-between">
                <span>Cálculo según tu perfil</span>
                <span className="font-telemetry text-water">{formatLiters(suggestedMl)}/día</span>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-telemetry text-[11px]">
                <span>Peso ({profile.weight} kg): {recommended.baseWeightMl} cc</span>
                {recommended.activityBonusMl > 0 && (
                  <span>Actividad: +{recommended.activityBonusMl} cc</span>
                )}
                <span>Sesión ({profile.sessionMinutes}m): +{recommended.workoutBonusMl} cc</span>
                {recommended.goalHabitBonusMl > 0 && (
                  <span>Meta/hábitos: +{recommended.goalHabitBonusMl} cc</span>
                )}
              </div>
              <div className="text-[11px] text-ink-muted pt-0.5">
                {settings.isCustomGoal
                  ? "Actualmente usando meta manual elegida por ti."
                  : "Sincronizada automáticamente con tu perfil."}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-ink mb-2">Meta diaria de agua</div>
              <div className="grid grid-cols-5 gap-1.5">
                {HYDRATION_GOAL_PRESETS.map((ml) => {
                  const selected = settings.dailyGoalMl === ml;
                  return (
                    <button
                      key={ml}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onUpdateSettings({ dailyGoalMl: ml, isCustomGoal: true })}
                      className={`min-h-[42px] rounded-xl border-2 font-telemetry text-xs font-bold cursor-pointer transition-colors ${
                        selected
                          ? "border-kinetic bg-kinetic text-white"
                          : "border-border-subtle bg-canvas text-ink hover:border-ink/40"
                      }`}
                    >
                      {formatLiters(ml)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-ink mb-2">Tamaño de cada toma (vaso)</div>
              <div className="grid grid-cols-5 gap-1.5">
                {HYDRATION_SERVING_PRESETS.map((cc) => {
                  const selected = settings.servingMl === cc;
                  return (
                    <button
                      key={cc}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onUpdateSettings({ servingMl: cc })}
                      className={`min-h-[42px] rounded-xl border-2 font-telemetry text-xs font-bold cursor-pointer transition-colors ${
                        selected
                          ? "border-water bg-water text-white"
                          : "border-border-subtle bg-canvas text-ink hover:border-ink/40"
                      }`}
                    >
                      {cc} cc
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="water-start-hour"
                  className="text-xs font-bold text-ink flex items-center gap-1 mb-1.5"
                >
                  <Clock className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                  <span>Primera toma</span>
                </label>
                <select
                  id="water-start-hour"
                  value={settings.startHour}
                  onChange={(e) => onUpdateSettings({ startHour: Number(e.target.value) })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border-subtle bg-canvas font-telemetry text-sm font-bold text-ink cursor-pointer"
                >
                  {START_HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="water-end-hour"
                  className="text-xs font-bold text-ink flex items-center gap-1 mb-1.5"
                >
                  <Clock className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                  <span>Última toma</span>
                </label>
                <select
                  id="water-end-hour"
                  value={settings.endHour}
                  onChange={(e) => onUpdateSettings({ endHour: Number(e.target.value) })}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-border-subtle bg-canvas font-telemetry text-sm font-bold text-ink cursor-pointer"
                >
                  {END_HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
