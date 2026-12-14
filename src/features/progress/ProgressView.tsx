import {
  CalendarPlus,
  Clock,
  Download,
  Flame,
  Scale,
  Sparkles,
  Trophy,
  Upload,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { CloudSyncCard } from "../../components/ui/CloudSyncCard";
import { toLocalIsoDate } from "../../domain/progressRules";
import type { PersistedStateV4, RpeFeedback, UserProfile, WorkoutProgress } from "../../domain/types";
import type { UseCloudSyncResult } from "../../hooks/useCloudSync";
import {
  downloadStateBackup,
  MAX_BACKUP_BYTES,
  parseImportedBackup,
} from "../../services/backup";
import { downloadCalendarIcs } from "../../services/calendarExport";

interface ProgressViewProps {
  profile: UserProfile;
  progress: WorkoutProgress;
  persistedState: PersistedStateV4;
  cloud: UseCloudSyncResult;
  onRecordWeight: (weightKg: number) => void;
  onImportBackup: (state: PersistedStateV4) => void;
  onNotify: (message: string) => void;
}

const RPE_BADGE: Record<RpeFeedback, { label: string; className: string }> = {
  easy: { label: "Fácil", className: "bg-recovery-soft text-recovery border-recovery-border" },
  ideal: { label: "Ideal", className: "bg-canvas text-ink border-border-subtle" },
  hard: { label: "Intenso", className: "bg-kinetic-soft text-kinetic border-kinetic-border" },
};

function WeightChart({
  entries,
  targetWeight,
}: {
  entries: Array<{ date: string; weight: number }>;
  targetWeight: number;
}) {
  if (entries.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-ink-muted">
        Registra tu primer peso para visualizar la tendencia hacia tu meta ({targetWeight} kg).
      </div>
    );
  }

  const values = [...entries.map((e) => e.weight), targetWeight];
  const minVal = Math.floor(Math.min(...values) - 1);
  const maxVal = Math.ceil(Math.max(...values) + 1);
  const span = Math.max(2, maxVal - minVal);

  const width = 420;
  const height = 160;
  const padX = 28;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const yFor = (val: number) => padY + innerH - ((val - minVal) / span) * innerH;
  const xFor = (idx: number) =>
    entries.length === 1 ? width / 2 : padX + (idx / (entries.length - 1)) * innerW;

  const points = entries.map((entry, idx) => `${xFor(idx)},${yFor(entry.weight)}`).join(" ");
  const targetY = yFor(targetWeight);

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Gráfica de evolución de peso hacia ${targetWeight} kg`}
        className="w-full h-40"
      >
        {/* Línea meta */}
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#0F5132"
          strokeWidth="1.5"
          strokeDasharray="5 5"
        />
        <text x={width - padX} y={targetY - 5} textAnchor="end" fontSize="10" fill="#0F5132" fontWeight="600">
          Meta {targetWeight} kg
        </text>

        {/* Curva de peso */}
        {entries.length > 1 && (
          <polyline
            fill="none"
            stroke="#0D5C63"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        )}

        {/* Puntos */}
        {entries.map((entry, idx) => {
          const cx = xFor(idx);
          const cy = yFor(entry.weight);
          return (
            <g key={entry.date}>
              <circle cx={cx} cy={cy} r="4.5" fill="#0C1B24" stroke="#FFFFFF" strokeWidth="2" />
              {(idx === 0 || idx === entries.length - 1) && (
                <text
                  x={cx}
                  y={cy - 9}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#0C1B24"
                  fontWeight="700"
                >
                  {entry.weight}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ProgressView({
  profile,
  progress,
  persistedState,
  cloud,
  onRecordWeight,
  onImportBackup,
  onNotify,
}: ProgressViewProps) {
  const [weightInput, setWeightInput] = useState<string>(String(profile.weight));
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const last28Days = useMemo(() => {
    const trainedSet = new Set(progress.sessionDates);
    const today = new Date();
    const todayIso = toLocalIsoDate(today);
    return Array.from({ length: 28 }, (_, idx) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (27 - idx));
      const iso = toLocalIsoDate(d);
      return {
        iso,
        dayNum: d.getDate(),
        trained: trainedSet.has(iso),
        isToday: iso === todayIso,
      };
    });
  }, [progress.sessionDates]);

  const handleSaveWeight = () => {
    const parsed = Number(weightInput);
    if (!Number.isFinite(parsed) || parsed < 35 || parsed > 220) {
      onNotify("Ingresa un peso válido entre 35 y 220 kg.");
      return;
    }
    onRecordWeight(parsed);
    onNotify(`Peso registrado: ${parsed.toFixed(1)} kg`);
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      onNotify("El archivo es demasiado grande (máximo 256 KB).");
      event.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      const restored = parseImportedBackup(text);
      if (!restored) {
        onNotify("El archivo no es un respaldo válido de CalisFlow.");
        return;
      }
      onImportBackup(restored);
      onNotify("Respaldo restaurado correctamente.");
    } catch {
      onNotify("No se pudo leer el archivo seleccionado.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div className="animate-view-enter pb-24 md:pb-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">Tu progreso</h1>
          <p className="text-sm text-ink-muted mt-1">
            Adherencia real, evolución de peso, historial y respaldo portátil de tus datos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            downloadCalendarIcs(profile);
            onNotify("Calendario .ics descargado para tus próximas 4 semanas.");
          }}
          className="min-h-[44px] px-4 rounded-xl bg-ink hover:bg-obsidian-card text-volt text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
        >
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          <span>Añadir plan a tu calendario (.ics)</span>
        </button>
      </div>

      {/* KPIs principales */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-surface p-4 rounded-2xl border border-border-subtle">
          <div className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
            Racha actual
          </div>
          <div className="font-telemetry text-2xl font-bold text-ink mt-1">
            {progress.streak} días
          </div>
          <div className="text-xs text-ink-muted mt-0.5">
            Mejor racha: <span className="font-telemetry font-semibold">{progress.bestStreak} d</span>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-2xl border border-border-subtle">
          <div className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-recovery" aria-hidden="true" />
            Sesiones totales
          </div>
          <div className="font-telemetry text-2xl font-bold text-ink mt-1">
            {progress.completedSessions.length}
          </div>
          <div className="text-xs text-ink-muted mt-0.5">
            {progress.history.length} registradas en historial
          </div>
        </div>

        <div className="bg-surface p-4 rounded-2xl border border-border-subtle">
          <div className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-ink" aria-hidden="true" />
            Tiempo entrenado
          </div>
          <div className="font-telemetry text-2xl font-bold text-ink mt-1">
            {progress.totalMinutesTrained} min
          </div>
          <div className="text-xs text-ink-muted mt-0.5">Acumulado en casa</div>
        </div>

        <div className="bg-surface p-4 rounded-2xl border border-border-subtle">
          <div className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
            Calibración RPE
          </div>
          <div className="font-telemetry text-2xl font-bold text-ink mt-1">
            {progress.intensityOffset > 0 ? `+${progress.intensityOffset}` : progress.intensityOffset}
          </div>
          <div className="text-xs text-ink-muted mt-0.5">Ajuste automático activo</div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendario de adherencia 28 días */}
        <section className="lg:col-span-5 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
          <h2 className="text-base font-extrabold text-ink">Constancia (últimos 28 días)</h2>
          <p className="text-xs text-ink-muted mt-1 mb-4">
            Cada cuadro resaltado representa un día en que completaste tu sesión en casa.
          </p>

          <div className="grid grid-cols-7 gap-2">
            {last28Days.map((day) => (
              <div
                key={day.iso}
                title={day.trained ? `${day.iso} · Entrenado` : day.iso}
                className={`aspect-square rounded-xl flex items-center justify-center font-telemetry text-xs font-bold border ${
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

          <div className="flex items-center gap-4 mt-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-obsidian inline-block" /> Entrenado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-kinetic-soft border border-kinetic inline-block" /> Hoy
            </span>
          </div>
        </section>

        {/* Evolución de peso */}
        <section className="lg:col-span-7 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-extrabold text-ink flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-kinetic" aria-hidden="true" />
                <span>Peso actual vs objetivo</span>
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Actual: <strong className="font-telemetry text-ink">{profile.weight} kg</strong> ·
                Meta: <strong className="font-telemetry text-recovery">{profile.targetWeight} kg</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="weight-log-input" className="sr-only">
                Registrar peso actual en kilogramos
              </label>
              <input
                id="weight-log-input"
                type="number"
                inputMode="decimal"
                step="0.1"
                min={35}
                max={220}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-24 min-h-[42px] px-3 rounded-xl border border-border-subtle bg-canvas font-telemetry text-sm font-bold text-ink"
              />
              <button
                type="button"
                onClick={handleSaveWeight}
                className="min-h-[42px] px-4 rounded-xl bg-kinetic hover:bg-kinetic-hover text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Registrar
              </button>
            </div>
          </div>

          <WeightChart entries={progress.weightLog} targetWeight={profile.targetWeight} />
        </section>
      </div>

      {/* Historial + Respaldo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle">
          <h2 className="text-base font-extrabold text-ink mb-3">Historial reciente</h2>
          {progress.history.length === 0 ? (
            <p className="text-sm text-ink-muted py-4">
              Aún no has completado sesiones. Cuando termines un entrenamiento guiado aparecerá aquí.
            </p>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {progress.history.slice(0, 8).map((item) => {
                const badge = item.rpe ? RPE_BADGE[item.rpe] : null;
                return (
                  <li key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-ink truncate">{item.dayTitle}</div>
                      <div className="font-telemetry text-xs text-ink-muted mt-0.5">
                        {item.date} · {Math.max(1, Math.round(item.durationSeconds / 60))} min ·{" "}
                        {item.totalBlocks} bloques
                      </div>
                    </div>
                    {badge && (
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border shrink-0 ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="lg:col-span-5 space-y-5">
          <CloudSyncCard cloud={cloud} onNotify={onNotify} />

          <section className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-ink">Respaldo portátil de tus datos</h2>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              Tus datos viven en tu dispositivo sin cuentas. Exporta una copia JSON para cambiar de
              teléfono o proteger tu progreso si limpias el navegador.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => {
                downloadStateBackup(persistedState);
                onNotify("Respaldo JSON descargado.");
              }}
              className="min-h-[46px] px-4 rounded-2xl bg-canvas border border-border-subtle hover:border-ink text-ink text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4 text-kinetic" aria-hidden="true" />
              <span>Exportar respaldo (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[46px] px-4 rounded-2xl bg-canvas border border-border-subtle hover:border-ink text-ink text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4 text-recovery" aria-hidden="true" />
              <span>Importar respaldo</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                void handleImportFile(e);
              }}
              className="sr-only"
              aria-label="Seleccionar archivo de respaldo JSON"
            />
          </div>
          </section>
        </div>
      </div>
    </div>
  );
}
