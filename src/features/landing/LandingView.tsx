import { ArrowRight, CheckCircle2, Clock, Home, LogIn, ShieldCheck, Sparkles } from "lucide-react";
import { ExerciseGif } from "../../components/ui/ExerciseGif";
import { MUSCLE_LABELS } from "../../data/constants";
import type { Exercise } from "../../domain/types";

interface LandingViewProps {
  previewExercise: Exercise | null;
  totalHomeExercises: number;
  onStartOnboarding: () => void;
  onOpenLogin: () => void;
}

export function LandingView({
  previewExercise,
  totalHomeExercises,
  onStartOnboarding,
  onOpenLogin,
}: LandingViewProps) {
  return (
    <div className="animate-view-enter py-4 sm:py-10 space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border-subtle text-xs font-semibold text-ink">
            <Home className="w-3.5 h-3.5 text-kinetic" aria-hidden="true" />
            <span>Sin máquinas de gimnasio · Adaptado a tu hogar</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.08] max-w-xl">
            Entrena calistenia en casa con un plan calibrado a tu vida diaria.
          </h1>

          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
            Ajustamos ejercicios, series y tiempos de descanso según tu nivel, sueño, molestias
            articulares y los objetos que realmente tienes en casa: suelo, silla, pared, mesa o
            toalla.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[52px] px-7 rounded-2xl bg-kinetic hover:bg-kinetic-hover text-white font-bold text-base inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors shadow-sm"
            >
              <span>Comenzar evaluación gratuita</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="min-h-[52px] px-5 rounded-2xl bg-surface border border-border-subtle hover:border-ink text-ink font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <LogIn className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              <span>Ya tengo cuenta</span>
            </button>
          </div>
          <p className="text-xs text-ink-muted">
            Toma 1 minuto · Empieza gratis sin registro y guarda tu progreso en la nube cuando quieras.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border-subtle max-w-lg">
            <div>
              <div className="font-telemetry text-xl font-bold text-ink">
                {totalHomeExercises > 0 ? `${totalHomeExercises}+` : "100%"}
              </div>
              <div className="text-xs text-ink-muted mt-0.5">Ejercicios en casa</div>
            </div>
            <div>
              <div className="font-telemetry text-xl font-bold text-ink">4 sem</div>
              <div className="text-xs text-ink-muted mt-0.5">Progresión guiada</div>
            </div>
            <div>
              <div className="font-telemetry text-xl font-bold text-ink">0</div>
              <div className="text-xs text-ink-muted mt-0.5">Máquinas necesarias</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-obsidian text-canvas rounded-3xl p-5 sm:p-6 border border-obsidian-border shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-volt">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Vista previa de sesión guiada
              </span>
              <span className="font-telemetry text-xs text-canvas/70">Serie 2 / 4</span>
            </div>

            <div className="bg-white rounded-2xl h-52 flex items-center justify-center overflow-hidden p-3">
              {previewExercise ? (
                <ExerciseGif
                  exercise={previewExercise}
                  className="max-h-full w-auto object-contain"
                />
              ) : (
                <div className="text-sm text-ink-muted">Cargando demostración...</div>
              )}
            </div>

            <div className="mt-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs font-medium text-canvas/70">
                  {previewExercise
                    ? (MUSCLE_LABELS[previewExercise.muscle] ?? previewExercise.muscle)
                    : "Empuje superior"}
                </span>
                <h2 className="font-display font-bold text-lg text-canvas truncate">
                  {previewExercise?.name ?? "Flexiones Clásicas en Suelo"}
                </h2>
              </div>
              <span className="font-telemetry text-sm font-bold px-3 py-1.5 rounded-xl bg-obsidian-card border border-obsidian-border text-volt shrink-0">
                12 reps
              </span>
            </div>

            <div className="mt-4 pt-4 border-t border-obsidian-border grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-obsidian-card px-3 py-2.5">
                <div className="text-canvas/65">Descanso calibrado</div>
                <div className="font-telemetry font-bold text-canvas mt-0.5">40 segundos</div>
              </div>
              <div className="rounded-xl bg-obsidian-card px-3 py-2.5">
                <div className="text-canvas/65">Modo enfoque</div>
                <div className="font-semibold text-volt mt-0.5">Cronómetro dual</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Cómo funciona CalisFlow" className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-surface p-6 rounded-2xl border border-border-subtle">
          <div className="w-10 h-10 rounded-xl bg-kinetic-soft text-kinetic flex items-center justify-center mb-4">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-bold text-base text-ink">Volumen real por tiempo disponible</h2>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
            Elegir 15, 25, 35 o 45 minutos ajusta la cantidad de ejercicios, series y descansos
            según tu índice de recuperación.
          </p>
        </article>

        <article className="bg-surface p-6 rounded-2xl border border-border-subtle">
          <div className="w-10 h-10 rounded-xl bg-recovery-soft text-recovery flex items-center justify-center mb-4">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-bold text-base text-ink">Protección ante lesiones y molestias</h2>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
            Filtramos impactos contraindicados para rodillas, muñecas, hombros o lumbar y mostramos
            pautas técnicas en cada movimiento.
          </p>
        </article>

        <article className="bg-surface p-6 rounded-2xl border border-border-subtle">
          <div className="w-10 h-10 rounded-xl bg-surface-muted text-ink flex items-center justify-center mb-4">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <h2 className="font-bold text-base text-ink">Entrenador interactivo paso a paso</h2>
          <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
            Cronómetro para planchas y cardio, descansos ajustables en vivo, reemplazo visual de
            ejercicios y soporte offline.
          </p>
        </article>
      </section>
    </div>
  );
}
