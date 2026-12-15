import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { formatLiters } from "../../domain/hydration";
import type { BiometricsResult, CatalogStatus } from "../../domain/types";

interface AnalyzingViewProps {
  biometrics: BiometricsResult;
  dailyWaterMl: number;
  servingMl: number;
  filteredCount: number;
  catalogStatus: CatalogStatus;
  onDone: () => void;
}

export function AnalyzingView({
  biometrics,
  dailyWaterMl,
  servingMl,
  filteredCount,
  catalogStatus,
  onDone,
}: AnalyzingViewProps) {
  const [completedSteps, setCompletedSteps] = useState(1);

  useEffect(() => {
    const t1 = window.setTimeout(() => setCompletedSteps(2), 450);
    const t2 = window.setTimeout(() => setCompletedSteps(3), 900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (completedSteps < 3 || catalogStatus === "loading") return;
    const finishTimer = window.setTimeout(() => {
      onDone();
    }, 380);
    return () => window.clearTimeout(finishTimer);
  }, [completedSteps, catalogStatus, onDone]);

  const checklist = [
    `Calibrando descansos a ${biometrics.recommendedRest}s según tu recuperación (${biometrics.recovery}%)`,
    `Activando avisos automáticos de agua: ${formatLiters(dailyWaterMl)} en ${Math.ceil(dailyWaterMl / servingMl)} tomas de ${servingMl} cc`,
    `Filtrando ${filteredCount > 0 ? filteredCount : "tus"} ejercicios compatibles con tu hogar sin máquinas`,
  ];

  return (
    <div className="max-w-md mx-auto py-14 animate-view-enter">
      <div className="bg-surface rounded-3xl p-6 sm:p-8 border border-border-subtle shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-ink text-volt flex items-center justify-center mb-5">
          <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold text-ink">Construyendo tu plan en casa</h1>
        <p className="text-sm text-ink-muted mt-1.5 mb-6">
          Estamos adaptando cada sesión a tu equipamiento y nivel.
        </p>

        <ul className="space-y-3" aria-live="polite">
          {checklist.map((label, idx) => {
            const isDone = completedSteps > idx;
            return (
              <li
                key={label}
                className={`flex items-start gap-2.5 text-sm transition-opacity ${
                  isDone ? "text-ink font-medium opacity-100" : "text-ink-muted opacity-60"
                }`}
              >
                <CheckCircle2
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isDone ? "text-recovery" : "text-border-subtle"
                  }`}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
