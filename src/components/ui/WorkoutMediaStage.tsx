import { useEffect, useMemo, useState } from "react";
import { MUSCLE_LABELS } from "../../data/constants";
import type { Exercise, WorkoutPhaseBlock } from "../../domain/types";
import { buildMediaCandidates } from "../../services/mediaFallback";

interface WorkoutMediaStageProps {
  exercise: Exercise;
  block: WorkoutPhaseBlock;
  heightClass?: string;
}

function MovementIllustration({ exerciseId, muscle }: { exerciseId: string; muscle: string }) {
  // Clean geometric motion cue SVG tailored to mobility & bodyweight movement families
  if (exerciseId.includes("wrist") || muscle === "forearms") {
    return (
      <svg viewBox="0 0 120 80" className="w-24 h-16 shrink-0" aria-hidden="true">
        <circle cx="60" cy="40" r="26" fill="none" stroke="#243B4A" strokeWidth="3" strokeDasharray="6 6" />
        <path
          d="M60 14 A26 26 0 0 1 86 40"
          fill="none"
          stroke="#2EE59D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M60 66 A26 26 0 0 1 34 40"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="60" cy="40" r="9" fill="#13232E" stroke="#F2F5F7" strokeWidth="2.5" />
        <path d="M82 35 L86 41 L91 35" fill="none" stroke="#2EE59D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M29 45 L34 39 L38 45" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (exerciseId.includes("cat-cow") || exerciseId.includes("child") || muscle === "spine") {
    return (
      <svg viewBox="0 0 120 80" className="w-24 h-16 shrink-0" aria-hidden="true">
        <path
          d="M20 52 Q60 18 100 52"
          fill="none"
          stroke="#2EE59D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M20 44 Q60 64 100 44"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeDasharray="5 5"
          strokeLinecap="round"
        />
        <circle cx="20" cy="48" r="4" fill="#F2F5F7" />
        <circle cx="100" cy="48" r="4" fill="#F2F5F7" />
      </svg>
    );
  }

  if (exerciseId.includes("shoulder") || exerciseId.includes("chest") || muscle === "delts" || muscle === "pectorals") {
    return (
      <svg viewBox="0 0 120 80" className="w-24 h-16 shrink-0" aria-hidden="true">
        <line x1="60" y1="22" x2="60" y2="62" stroke="#F2F5F7" strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="16" r="6" fill="#F2F5F7" />
        <path d="M24 38 Q60 20 96 38" fill="none" stroke="#2EE59D" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="24" cy="38" r="4" fill="#38BDF8" />
        <circle cx="96" cy="38" r="4" fill="#38BDF8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 80" className="w-24 h-16 shrink-0" aria-hidden="true">
      <rect x="18" y="54" width="84" height="4" rx="2" fill="#243B4A" />
      <path d="M30 46 L50 28 L70 46 L90 22" fill="none" stroke="#2EE59D" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="90" cy="22" r="5" fill="#38BDF8" />
    </svg>
  );
}

export function WorkoutMediaStage({
  exercise,
  block,
  heightClass = "min-h-48 sm:min-h-56 md:min-h-80",
}: WorkoutMediaStageProps) {
  const candidates = useMemo(
    () => buildMediaCandidates({ gifUrl: exercise.gifUrl, file: exercise.file }),
    [exercise.gifUrl, exercise.file]
  );
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [exercise.id, exercise.gifUrl, exercise.file]);

  const currentSrc = candidates[candidateIdx];

  if (currentSrc) {
    return (
      <div
        className={`bg-white rounded-2xl overflow-hidden flex items-center justify-center p-3 ${heightClass}`}
      >
        <img
          src={currentSrc}
          alt={`Demostración técnica de ${exercise.name}`}
          crossOrigin="anonymous"
          decoding="async"
          onError={() => setCandidateIdx((prev) => prev + 1)}
          className="max-h-44 sm:max-h-52 md:max-h-72 w-auto object-contain"
        />
      </div>
    );
  }

  const instructions =
    Array.isArray(exercise.instructions) && exercise.instructions.length > 0
      ? exercise.instructions
      : ["Mantén el abdomen firme, controla el rango de movimiento y respira de forma constante."];

  const headerTag =
    block === "warmup"
      ? "Guía de movilidad"
      : block === "cooldown"
        ? "Guía de estiramiento"
        : "Guía técnica paso a paso";

  return (
    <div
      className={`rounded-2xl bg-obsidian border border-obsidian-border p-5 sm:p-6 flex flex-col justify-between text-left ${heightClass}`}
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-obsidian-border">
        <div>
          <span className="font-telemetry text-[11px] font-bold uppercase tracking-wider text-volt">
            {headerTag}
          </span>
          <div className="text-sm font-bold text-canvas mt-1">
            {MUSCLE_LABELS[exercise.muscle] ?? exercise.muscle}
          </div>
          <div className="text-xs text-canvas/65 mt-0.5">
            Sigue los pasos manteniendo respiración fluida
          </div>
        </div>
        <MovementIllustration exerciseId={exercise.id} muscle={exercise.muscle} />
      </div>

      <ol className="space-y-3 mt-4 flex-1 flex flex-col justify-center">
        {instructions.slice(0, 3).map((stepText, idx) => (
          <li key={idx} className="flex items-start gap-3 text-sm text-canvas/90 leading-snug">
            <span className="font-telemetry text-xs font-bold w-6 h-6 rounded-lg bg-obsidian-card border border-volt/40 text-volt flex items-center justify-center shrink-0 mt-0.5">
              {idx + 1}
            </span>
            <span>{stepText}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
