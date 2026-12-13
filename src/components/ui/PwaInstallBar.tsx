import { Download, RefreshCw, Share, Smartphone, WifiOff, X } from "lucide-react";

interface PwaStatusBarsProps {
  isOffline: boolean;
  updateAvailable: boolean;
  canPromptInstall: boolean;
  installDismissed: boolean;
  showIosGuide: boolean;
  isWorkoutMode: boolean;
  onInstall: () => void;
  onDismissInstall: () => void;
  onCloseIosGuide: () => void;
  onApplyUpdate: () => void;
}

export function PwaStatusBars({
  isOffline,
  updateAvailable,
  canPromptInstall,
  installDismissed,
  showIosGuide,
  isWorkoutMode,
  onInstall,
  onDismissInstall,
  onCloseIosGuide,
  onApplyUpdate,
}: PwaStatusBarsProps) {
  return (
    <>
      {!isWorkoutMode && (isOffline || updateAvailable) && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 space-y-2">
          {updateAvailable && (
            <div
              role="status"
              className="rounded-2xl bg-ink text-canvas px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm border border-obsidian-border"
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 text-volt shrink-0" aria-hidden="true" />
                <span>Hay una nueva versión de CalisFlow lista para usar.</span>
              </div>
              <button
                type="button"
                onClick={onApplyUpdate}
                className="min-h-[38px] px-4 rounded-xl bg-volt hover:bg-volt-hover text-obsidian font-bold text-xs cursor-pointer transition-colors"
              >
                Actualizar ahora
              </button>
            </div>
          )}

          {isOffline && (
            <div
              role="status"
              className="rounded-2xl bg-caution-soft border border-caution-border px-4 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm text-caution"
            >
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Sin conexión a internet: tu plan, perfil y temporizador siguen funcionando offline.
              </span>
            </div>
          )}
        </div>
      )}

      {!isWorkoutMode && canPromptInstall && !installDismissed && (
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3">
          <div className="rounded-2xl bg-surface border border-border-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-obsidian text-volt flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-ink">Instala CalisFlow en tu dispositivo</div>
                <div className="text-xs text-ink-muted">
                  Acceso a pantalla completa, carga instantánea y entrenamiento sin conexión.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onInstall}
                className="min-h-[40px] px-4 rounded-xl bg-kinetic hover:bg-kinetic-hover text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Instalar app</span>
              </button>
              <button
                type="button"
                onClick={onDismissInstall}
                aria-label="Ocultar aviso de instalación"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-muted hover:bg-border-subtle text-ink flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showIosGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 bg-obsidian/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseIosGuide();
          }}
        >
          <div className="bg-surface rounded-3xl max-w-md w-full p-6 border border-border-subtle shadow-2xl animate-view-enter">
            <div className="flex items-start justify-between gap-3 mb-3">
              <h3 id="ios-install-title" className="text-lg font-extrabold text-ink">
                Instalar CalisFlow en iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={onCloseIosGuide}
                aria-label="Cerrar instrucciones de instalación"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-muted text-ink flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-ink-muted mb-4">
              Safari en iOS permite instalar la app directamente en tu pantalla de inicio en 2 pasos:
            </p>
            <ol className="space-y-3 text-sm text-ink list-decimal list-inside">
              <li className="leading-relaxed">
                Toca el botón{" "}
                <span className="inline-flex items-center gap-1 font-bold text-kinetic">
                  <Share className="w-3.5 h-3.5" aria-hidden="true" /> Compartir
                </span>{" "}
                en la barra de Safari.
              </li>
              <li className="leading-relaxed">
                Elige <strong>&ldquo;Añadir a pantalla de inicio&rdquo;</strong> y confirma en{" "}
                <strong>Añadir</strong>.
              </li>
            </ol>
            <button
              type="button"
              onClick={onCloseIosGuide}
              className="w-full min-h-[46px] mt-5 rounded-2xl bg-ink text-canvas font-bold text-sm cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
