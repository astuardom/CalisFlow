import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  Cloud,
  Download,
  Droplets,
  Dumbbell,
  LayoutDashboard,
  SlidersHorizontal,
  UserCircle2,
  X,
} from "lucide-react";
import type { AppView } from "../../domain/types";

interface HeaderProps {
  view: AppView;
  onboardingStep: number;
  onboardingCompleted: boolean;
  canPromptInstall: boolean;
  isCloudSignedIn: boolean;
  displayName?: string;
  onOpenAuth: (tab: "login" | "signup") => void;
  onInstallApp: () => void;
  onGoHome: () => void;
  onSelectView: (view: AppView) => void;
  onStartOnboarding: () => void;
}

export function Header({
  view,
  onboardingStep,
  onboardingCompleted,
  canPromptInstall,
  isCloudSignedIn,
  displayName,
  onOpenAuth,
  onInstallApp,
  onGoHome,
  onSelectView,
  onStartOnboarding,
}: HeaderProps) {
  if (view === "workout") return null;

  return (
    <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-md border-b border-border-subtle pt-[env(safe-area-inset-top)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 cursor-pointer rounded-xl py-1 pr-2 text-left transition-opacity hover:opacity-85"
            aria-label="Ir al inicio de CalisFlow"
          >
            <span className="w-9 h-9 rounded-xl bg-ink text-canvas flex items-center justify-center shadow-xs">
              <Dumbbell className="w-5 h-5 text-volt" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-display font-extrabold text-lg tracking-tight text-ink">
                CalisFlow
              </span>
              <span className="text-[11px] font-medium text-ink-muted hidden sm:inline">
                Calistenia en casa
              </span>
            </span>
          </button>

          {onboardingCompleted &&
            (view === "overview" ||
              view === "dashboard" ||
              view === "library" ||
              view === "progress" ||
              view === "hydration" ||
              view === "skills") && (
            <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSelectView("overview")}
                aria-current={view === "overview" ? "page" : undefined}
                className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  view === "overview"
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                Resumen
              </button>
              <button
                type="button"
                onClick={() => onSelectView("dashboard")}
                aria-current={view === "dashboard" ? "page" : undefined}
                className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  view === "dashboard"
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                Plan
              </button>
              <button
                type="button"
                onClick={() => onSelectView("skills")}
                aria-current={view === "skills" ? "page" : undefined}
                className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  view === "skills"
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <Award className="w-4 h-4" aria-hidden="true" />
                Habilidades
              </button>
              <button
                type="button"
                onClick={() => onSelectView("hydration")}
                aria-current={view === "hydration" ? "page" : undefined}
                className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  view === "hydration"
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <Droplets className="w-4 h-4" aria-hidden="true" />
                Agua
              </button>
              <button
                type="button"
                onClick={() => onSelectView("library")}
                aria-current={view === "library" ? "page" : undefined}
                className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  view === "library"
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                Biblioteca
              </button>
              <button
                type="button"
                onClick={() => onSelectView("progress")}
                aria-current={view === "progress" ? "page" : undefined}
                className={`min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  view === "progress"
                    ? "bg-ink text-canvas"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                }`}
              >
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                Progreso
              </button>
              <button
                type="button"
                onClick={onStartOnboarding}
                className="min-h-[40px] px-3 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                Perfil
              </button>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {onboardingCompleted &&
            (view === "overview" ||
              view === "dashboard" ||
              view === "library" ||
              view === "progress" ||
              view === "hydration" ||
              view === "skills") && (
              <>
                <button
                  type="button"
                  onClick={() => onSelectView("skills")}
                  aria-label="Abrir rutas de habilidades"
                  className={`md:hidden min-w-[40px] min-h-[40px] px-2.5 rounded-xl border inline-flex items-center justify-center cursor-pointer transition-colors ${
                    view === "skills"
                      ? "border-kinetic bg-kinetic-soft text-kinetic"
                      : "border-border-subtle bg-surface hover:bg-surface-muted text-ink"
                  }`}
                >
                  <Award className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectView("library")}
                  aria-label="Abrir biblioteca de ejercicios"
                  className={`md:hidden min-w-[40px] min-h-[40px] px-2.5 rounded-xl border inline-flex items-center justify-center cursor-pointer transition-colors ${
                    view === "library"
                      ? "border-kinetic bg-kinetic-soft text-kinetic"
                      : "border-border-subtle bg-surface hover:bg-surface-muted text-ink"
                  }`}
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  aria-label="Editar perfil y equipamiento"
                  className="md:hidden min-w-[40px] min-h-[40px] px-2.5 rounded-xl border border-border-subtle bg-surface hover:bg-surface-muted text-ink inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            )}

          {view !== "onboarding" && view !== "analyzing" && (
            <button
              type="button"
              onClick={() => onOpenAuth(isCloudSignedIn ? "login" : view === "landing" ? "login" : "signup")}
              aria-label={isCloudSignedIn ? "Ver cuenta sincronizada" : "Iniciar sesión o crear cuenta"}
              className={`min-h-[40px] px-3 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isCloudSignedIn
                  ? "border-recovery-border bg-recovery-soft text-recovery"
                  : "border-border-subtle bg-surface hover:bg-surface-muted text-ink"
              }`}
            >
              {isCloudSignedIn ? (
                <>
                  <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {displayName || "Nube"}
                  </span>
                </>
              ) : (
                <>
                  <UserCircle2 className="w-4 h-4 text-kinetic shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {view === "landing" ? "Entrar" : "Guardar"}
                  </span>
                </>
              )}
            </button>
          )}

          {canPromptInstall && view !== "onboarding" && (
            <button
              type="button"
              onClick={onInstallApp}
              aria-label="Instalar CalisFlow como aplicación"
              className="min-h-[40px] px-3 rounded-xl border border-border-subtle bg-surface hover:bg-surface-muted text-ink text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-4 h-4 text-kinetic" aria-hidden="true" />
              <span className="hidden sm:inline">Instalar</span>
            </button>
          )}

          {view === "landing" && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="min-h-[44px] px-4 sm:px-5 rounded-xl bg-kinetic hover:bg-kinetic-hover text-white text-sm font-semibold cursor-pointer transition-colors shadow-xs"
            >
              Crear mi plan
            </button>
          )}

          {view === "onboarding" && (
            <div className="flex items-center gap-3">
              <span className="font-telemetry text-xs font-semibold text-ink-muted">
                Paso {onboardingStep}/6
              </span>
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[44px] px-3 rounded-xl border border-border-subtle bg-surface hover:bg-surface-muted text-ink text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                aria-label="Salir de la evaluación"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
