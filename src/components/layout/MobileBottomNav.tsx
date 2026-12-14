import { BarChart3, CalendarDays, Droplets, LayoutDashboard, Play } from "lucide-react";
import type { AppView } from "../../domain/types";

interface MobileBottomNavProps {
  view: AppView;
  onboardingCompleted: boolean;
  onSelectView: (view: AppView) => void;
  onStartWorkout: () => void;
}

export function MobileBottomNav({
  view,
  onboardingCompleted,
  onSelectView,
  onStartWorkout,
}: MobileBottomNavProps) {
  if (
    !onboardingCompleted ||
    (view !== "overview" &&
      view !== "dashboard" &&
      view !== "library" &&
      view !== "progress" &&
      view !== "hydration" &&
      view !== "skills")
  ) {
    return null;
  }

  return (
    <nav
      aria-label="Navegación móvil"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border-subtle pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
    >
      <div className="grid grid-cols-5 gap-1 px-1.5 py-1.5">
        <button
          type="button"
          onClick={() => onSelectView("overview")}
          aria-current={view === "overview" ? "page" : undefined}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
            view === "overview" ? "text-kinetic bg-kinetic-soft" : "text-ink-muted"
          }`}
        >
          <LayoutDashboard className="w-5 h-5" aria-hidden="true" />
          <span>Resumen</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("dashboard")}
          aria-current={view === "dashboard" ? "page" : undefined}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
            view === "dashboard" ? "text-kinetic bg-kinetic-soft" : "text-ink-muted"
          }`}
        >
          <CalendarDays className="w-5 h-5" aria-hidden="true" />
          <span>Plan</span>
        </button>

        <button
          type="button"
          onClick={onStartWorkout}
          className="min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer bg-obsidian text-volt transition-opacity active:opacity-90"
        >
          <Play className="w-5 h-5 fill-current" aria-hidden="true" />
          <span>Entrenar</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("hydration")}
          aria-current={view === "hydration" ? "page" : undefined}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
            view === "hydration" ? "text-water bg-water-soft" : "text-ink-muted"
          }`}
        >
          <Droplets className="w-5 h-5" aria-hidden="true" />
          <span>Agua</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("progress")}
          aria-current={view === "progress" ? "page" : undefined}
          className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
            view === "progress" ? "text-kinetic bg-kinetic-soft" : "text-ink-muted"
          }`}
        >
          <BarChart3 className="w-5 h-5" aria-hidden="true" />
          <span>Progreso</span>
        </button>
      </div>
    </nav>
  );
}
