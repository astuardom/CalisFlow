import { AlertTriangle, Home, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { MUSCLE_LABELS } from "../../data/constants";
import { getHomePropTip } from "../../domain/homeTips";
import { getInjuryWarning } from "../../domain/injuryRules";
import type { EquipmentType, Exercise, InjuryType } from "../../domain/types";
import { ExerciseGif } from "./ExerciseGif";

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  equipment: EquipmentType[];
  injuries: InjuryType[];
  onClose: () => void;
}

export function ExerciseDetailModal({
  exercise,
  equipment,
  injuries,
  onClose,
}: ExerciseDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!exercise) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current?.focus();
    };
  }, [exercise]);

  if (!exercise) return null;

  const homeTip = getHomePropTip(exercise, equipment);
  const injuryWarning = getInjuryWarning(exercise, injuries);
  const instructions =
    Array.isArray(exercise.instructions) && exercise.instructions.length > 0
      ? exercise.instructions
      : ["Mantén el abdomen firme, respira de forma constante y controla el ritmo de cada repetición."];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-detail-title"
      className="fixed inset-0 z-50 bg-obsidian/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-border-subtle p-5 sm:p-6 animate-view-enter">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="inline-block text-xs font-semibold text-kinetic bg-kinetic-soft border border-kinetic-border px-2.5 py-0.5 rounded-lg">
              {MUSCLE_LABELS[exercise.muscle] ?? exercise.muscle}
            </span>
            <h3
              id="exercise-detail-title"
              className="text-xl font-extrabold text-ink mt-2 leading-snug"
            >
              {exercise.name}
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del ejercicio"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-surface-muted hover:bg-border-subtle flex items-center justify-center text-ink cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-white rounded-2xl overflow-hidden flex items-center justify-center mb-4 border border-border-subtle h-60">
          <ExerciseGif exercise={exercise} className="max-h-full w-auto object-contain" />
        </div>

        <div className="space-y-2.5 mb-5">
          <div className="p-3.5 rounded-2xl bg-recovery-soft border border-recovery-border text-sm text-recovery flex items-start gap-2.5">
            <Home className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{homeTip}</span>
          </div>

          {injuryWarning && (
            <div className="p-3.5 rounded-2xl bg-caution-soft border border-caution-border text-sm text-caution flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{injuryWarning}</span>
            </div>
          )}
        </div>

        <h4 className="text-sm font-bold text-ink mb-2.5">Ejecución paso a paso</h4>
        <ol className="space-y-2.5 text-sm text-ink-muted list-decimal list-inside leading-relaxed">
          {instructions.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
