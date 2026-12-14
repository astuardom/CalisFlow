import { Activity } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MUSCLE_LABELS } from "../../data/constants";
import type { Exercise } from "../../domain/types";
import { buildMediaCandidates } from "../../services/mediaFallback";

interface ExerciseGifProps {
  exercise: Pick<Exercise, "id" | "name" | "muscle" | "gifUrl" | "file">;
  className?: string;
  compact?: boolean;
}

export function ExerciseGif({ exercise, className = "", compact = false }: ExerciseGifProps) {
  const candidates = useMemo(
    () => buildMediaCandidates({ gifUrl: exercise.gifUrl, file: exercise.file }),
    [exercise.gifUrl, exercise.file]
  );
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [exercise.id, exercise.gifUrl, exercise.file]);

  const currentSrc = candidates[candidateIdx];

  if (!currentSrc) {
    return (
      <div
        role="img"
        aria-label={`Guía por instrucciones para ${exercise.name}`}
        className={`w-full h-full flex flex-col items-center justify-center text-center bg-surface-muted/80 text-ink-muted p-4 ${className}`}
      >
        <Activity
          className={compact ? "w-5 h-5 mb-1 text-kinetic" : "w-8 h-8 mb-2 text-kinetic"}
          aria-hidden="true"
        />
        {!compact && (
          <>
            <span className="text-xs font-bold text-ink">
              {MUSCLE_LABELS[exercise.muscle] ?? exercise.muscle}
            </span>
            <span className="text-[11px] text-ink-muted mt-0.5">Ver pasos técnicos</span>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={`Demostración técnica de ${exercise.name}`}
      crossOrigin="anonymous"
      loading="lazy"
      decoding="async"
      onError={() => setCandidateIdx((prev) => prev + 1)}
      className={className}
    />
  );
}
