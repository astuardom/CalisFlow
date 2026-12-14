import { ArrowRightLeft, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { MUSCLE_LABELS } from "../../data/constants";
import type { Exercise } from "../../domain/types";
import { ExerciseGif } from "./ExerciseGif";

interface SwapExerciseModalProps {
  currentExercise: Exercise | null;
  candidates: Exercise[];
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

export function SwapExerciseModal({
  currentExercise,
  candidates,
  onSelect,
  onClose,
}: SwapExerciseModalProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!currentExercise) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [currentExercise]);

  if (!currentExercise) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="swap-modal-title"
      className="fixed inset-0 z-50 bg-obsidian/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-border-subtle overflow-hidden animate-view-enter">
        <div className="p-5 border-b border-border-subtle flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-kinetic">
              <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Reemplazar ejercicio
            </span>
            <h3 id="swap-modal-title" className="text-lg font-extrabold text-ink mt-1">
              Alternativas para {currentExercise.name}
            </h3>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de reemplazo"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-surface-muted hover:bg-border-subtle flex items-center justify-center text-ink cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5">
          {candidates.length === 0 ? (
            <p className="text-sm text-ink-muted py-6 text-center">
              No hay más variantes disponibles para tu equipamiento actual sin repetir ejercicios de hoy.
            </p>
          ) : (
            candidates.slice(0, 12).map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                onClick={() => onSelect(candidate)}
                className="w-full p-3 rounded-2xl border border-border-subtle hover:border-kinetic bg-surface hover:bg-kinetic-soft/40 flex items-center gap-3.5 text-left cursor-pointer transition-colors"
              >
                <div className="w-16 h-16 rounded-xl bg-white border border-border-subtle overflow-hidden shrink-0 flex items-center justify-center">
                  <ExerciseGif
                    exercise={candidate}
                    compact
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold text-ink-muted">
                    {MUSCLE_LABELS[candidate.muscle] ?? candidate.muscle}
                  </span>
                  <div className="font-bold text-sm text-ink truncate">{candidate.name}</div>
                </div>
                <span className="text-xs font-semibold text-kinetic shrink-0">Elegir</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
