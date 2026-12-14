import { Award, Check, Lock, Sparkles, Target } from "lucide-react";
import { useMemo, useState } from "react";
import {
  getSkillProgressSummary,
  SKILL_BRANCHES,
  type SkillBranchId,
} from "../../domain/skillTrees";

interface SkillsViewProps {
  unlockedSkillIds: string[];
  onToggleSkill: (skillId: string) => void;
}

export function SkillsView({ unlockedSkillIds, onToggleSkill }: SkillsViewProps) {
  const [activeBranch, setActiveBranch] = useState<SkillBranchId | "all">("all");
  const unlockedSet = useMemo(() => new Set(unlockedSkillIds), [unlockedSkillIds]);
  const summary = useMemo(() => getSkillProgressSummary(unlockedSkillIds), [unlockedSkillIds]);

  const visibleBranches =
    activeBranch === "all"
      ? SKILL_BRANCHES
      : SKILL_BRANCHES.filter((b) => b.id === activeBranch);

  return (
    <div className="animate-view-enter pb-24 md:pb-8 space-y-6">
      {/* Banner de rango y XP */}
      <section className="bg-obsidian text-canvas rounded-3xl p-5 sm:p-6 border border-obsidian-border shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-telemetry text-xs font-bold px-3 py-1 rounded-full bg-volt/15 border border-volt/40 text-volt">
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              Rango actual · {summary.rankTitle}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-canvas mt-2.5 leading-tight">
              Rutas de habilidades de calistenia
            </h1>
            <p className="text-sm text-canvas/75 mt-1">
              Marca cada hito cuando logres completarlo con técnica limpia en casa para desbloquear
              el siguiente nivel.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <div className="rounded-2xl bg-obsidian-card border border-obsidian-border px-4 py-3 text-center">
              <div className="text-xs text-canvas/65">Logrados</div>
              <div className="font-telemetry text-xl font-extrabold text-volt mt-0.5">
                {summary.unlockedCount}/{summary.totalCount}
              </div>
            </div>
            <div className="rounded-2xl bg-obsidian-card border border-obsidian-border px-4 py-3 text-center">
              <div className="text-xs text-canvas/65">XP Total</div>
              <div className="font-telemetry text-xl font-extrabold text-canvas mt-0.5">
                {summary.totalXp}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-telemetry text-canvas/75 mb-1.5">
            <span>Progreso global del árbol</span>
            <span>{summary.percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Progreso total de habilidades"
            aria-valuenow={summary.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 rounded-full bg-obsidian-card border border-obsidian-border overflow-hidden"
          >
            <div
              className="h-full bg-volt rounded-full transition-all duration-300"
              style={{ width: `${summary.percent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filtro rápido por rama */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={activeBranch === "all"}
          onClick={() => setActiveBranch("all")}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
            activeBranch === "all"
              ? "bg-kinetic text-white border-kinetic"
              : "bg-surface text-ink-muted border-border-subtle hover:text-ink"
          }`}
        >
          Todas las rutas (4)
        </button>
        {SKILL_BRANCHES.map((branch) => (
          <button
            key={branch.id}
            type="button"
            aria-pressed={activeBranch === branch.id}
            onClick={() => setActiveBranch(branch.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
              activeBranch === branch.id
                ? "bg-kinetic text-white border-kinetic"
                : "bg-surface text-ink-muted border-border-subtle hover:text-ink"
            }`}
          >
            {branch.title.split(" ")[0]}
          </button>
        ))}
      </div>

      {/* Árboles de habilidades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleBranches.map((branch) => {
          const branchDone = branch.nodes.filter((n) => unlockedSet.has(n.id)).length;
          const nextUncompletedIdx = branch.nodes.findIndex((n) => !unlockedSet.has(n.id));

          return (
            <section
              key={branch.id}
              className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-ink">{branch.title}</h2>
                  <p className="text-xs text-ink-muted mt-0.5">{branch.subtitle}</p>
                </div>
                <span className="font-telemetry text-xs font-bold px-2.5 py-1 rounded-lg bg-canvas border border-border-subtle text-ink shrink-0">
                  {branchDone}/{branch.nodes.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {branch.nodes.map((node, idx) => {
                  const isUnlocked = unlockedSet.has(node.id);
                  const isNextTarget = idx === nextUncompletedIdx;
                  const isLockedPreview = !isUnlocked && idx > nextUncompletedIdx && nextUncompletedIdx !== -1;

                  return (
                    <div
                      key={node.id}
                      className={`p-3.5 rounded-2xl border-2 transition-colors ${
                        isUnlocked
                          ? "bg-recovery-soft border-recovery-border"
                          : isNextTarget
                            ? "bg-kinetic-soft border-kinetic"
                            : "bg-canvas border-border-subtle opacity-80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-telemetry text-xs font-bold ${
                              isUnlocked
                                ? "bg-recovery text-white"
                                : isNextTarget
                                  ? "bg-kinetic text-white"
                                  : "bg-surface text-ink-muted border border-border-subtle"
                            }`}
                          >
                            {isUnlocked ? (
                              <Check className="w-4 h-4" aria-hidden="true" />
                            ) : isNextTarget ? (
                              <Target className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-telemetry text-[11px] font-bold text-ink-muted">
                                Nivel {node.tier}
                              </span>
                              <span className="font-telemetry text-[11px] font-bold text-kinetic inline-flex items-center gap-0.5">
                                <Sparkles className="w-3 h-3" aria-hidden="true" />+{node.xp} XP
                              </span>
                              {isNextTarget && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-kinetic text-white">
                                  SIGUIENTE RETO
                                </span>
                              )}
                            </div>
                            <h3 className="font-bold text-sm text-ink mt-0.5">{node.title}</h3>
                            <div className="font-telemetry text-xs font-semibold text-recovery mt-0.5">
                              Meta: {node.target}
                            </div>
                            <p className="text-xs text-ink-muted mt-1 leading-snug">{node.tip}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-pressed={isUnlocked}
                          onClick={() => onToggleSkill(node.id)}
                          className={`min-h-[38px] px-3 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                            isUnlocked
                              ? "bg-surface border border-recovery-border text-recovery hover:bg-canvas"
                              : isNextTarget
                                ? "bg-kinetic text-white hover:bg-kinetic-hover"
                                : isLockedPreview
                                  ? "bg-surface border border-border-subtle text-ink-muted hover:text-ink"
                                  : "bg-surface border border-border-subtle text-ink"
                          }`}
                        >
                          {isUnlocked ? "Logrado" : "Marcar"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
