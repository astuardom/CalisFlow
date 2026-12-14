import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MIN_PASSWORD_LENGTH, type UseCloudSyncResult } from "../../hooks/useCloudSync";

export type AuthModalInitialTab = "signup" | "login" | "magic";

interface AuthModalProps {
  isOpen: boolean;
  initialTab?: AuthModalInitialTab;
  currentDisplayName?: string;
  cloud: UseCloudSyncResult;
  onSaveDisplayName: (name: string) => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function AuthModal({
  isOpen,
  initialTab = "signup",
  currentDisplayName = "",
  cloud,
  onSaveDisplayName,
  onClose,
  onNotify,
}: AuthModalProps) {
  const [tab, setTab] = useState<AuthModalInitialTab>(initialTab);
  const [name, setName] = useState(currentDisplayName);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  const wasOpenRef = useRef(false);

  onCloseRef.current = onClose;

  // Initialize form state ONLY on open transition (false -> true) so parent re-renders
  // (e.g. hydration clock ticks, toast updates, or displayName saves) never reset user input or tab
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setTab(initialTab);
      setName(currentDisplayName);
      setFeedback(null);
    }
    wasOpenRef.current = isOpen;
  }, [currentDisplayName, initialTab, isOpen]);

  // Body scroll lock, initial focus & Escape listener scoped strictly to isOpen
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setFeedback({ ok: false, text: "Ingresa un correo electrónico válido." });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const cleanName = name.trim();
      if (tab === "signup") {
        const res = await cloud.signUpWithPassword(email, password, cleanName || undefined);
        setFeedback({ ok: res.ok, text: res.message });
        if (res.ok) {
          if (cleanName) {
            onSaveDisplayName(cleanName);
          }
          onNotify(res.message);
          if (res.signedIn) {
            onClose();
          }
        }
      } else if (tab === "login") {
        const res = await cloud.signInWithPassword(email, password);
        setFeedback({ ok: res.ok, text: res.message });
        if (res.ok) {
          onNotify(res.message);
          onClose();
        }
      } else {
        const res = await cloud.signInWithMagicLink(email);
        setFeedback({ ok: res.ok, text: res.message });
        if (res.ok) {
          onNotify(res.message);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-obsidian/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl border border-border-subtle p-5 sm:p-6 animate-view-enter">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-obsidian text-volt flex items-center justify-center shrink-0">
              {cloud.user ? (
                <Cloud className="w-5 h-5" aria-hidden="true" />
              ) : (
                <UserPlus className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 id="auth-modal-title" className="text-lg font-extrabold text-ink leading-tight">
                {cloud.user ? "Tu cuenta en la nube" : "Guarda tu progreso en la nube"}
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                {cloud.user
                  ? "Sincronizado automáticamente con Supabase"
                  : "100% gratis y opcional · Acceso desde cualquier dispositivo"}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de cuenta"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-surface-muted hover:bg-border-subtle text-ink flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {!cloud.isConfigured ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-canvas border border-border-subtle flex items-start gap-3">
              <CloudOff className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-ink-muted leading-relaxed">
                <strong className="text-ink block mb-1">Modo local activo</strong>
                {import.meta.env.DEV ? (
                  <>
                    Tus rutinas, hidratación y rachas ya se guardan localmente. Para activar cuentas
                    en la nube en desarrollo, configura{" "}
                    <code className="font-telemetry">VITE_SUPABASE_URL</code> y{" "}
                    <code className="font-telemetry">VITE_SUPABASE_ANON_KEY</code> en{" "}
                    <code className="font-telemetry">.env.local</code>.
                  </>
                ) : (
                  <>
                    La sincronización en la nube no está disponible temporalmente. Tus rutinas,
                    hidratación y rachas siguen guardándose de forma segura en este dispositivo.
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] rounded-2xl bg-ink text-canvas font-bold text-sm cursor-pointer"
            >
              Seguir en este dispositivo
            </button>
          </div>
        ) : cloud.user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-recovery-soft border border-recovery-border space-y-1.5">
              <div className="text-xs font-semibold text-recovery">Sesión conectada</div>
              <div className="font-bold text-sm text-ink break-all">{cloud.user.email}</div>
              <div className="text-xs font-semibold inline-flex items-center gap-1.5">
                {cloud.status === "syncing" ? (
                  <span className="text-kinetic inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Sincronizando...</span>
                  </span>
                ) : cloud.status === "error" ? (
                  <span className="text-caution inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{cloud.errorMessage ?? "Error al sincronizar. Intenta de nuevo."}</span>
                  </span>
                ) : (
                  <span className="text-recovery inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Progreso respaldado{" "}
                      {cloud.lastSyncedAt
                        ? `(${new Date(cloud.lastSyncedAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })})`
                        : ""}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={cloud.status === "syncing"}
                onClick={async () => {
                  const ok = await cloud.syncNow();
                  onNotify(
                    ok ? "Sincronización completada." : "No se pudo sincronizar ahora."
                  );
                }}
                className="min-h-[46px] px-4 rounded-2xl bg-ink text-volt font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Sincronizar ahora</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await cloud.signOut();
                  onNotify("Sesión cerrada y datos locales limpiados de este dispositivo.");
                  onClose();
                }}
                className="min-h-[46px] px-4 rounded-2xl bg-canvas border border-border-subtle hover:border-kinetic text-ink hover:text-kinetic font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              role="tablist"
              aria-label="Modo de acceso"
              className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-canvas border border-border-subtle text-xs font-bold"
            >
              {(
                [
                  { id: "signup", label: "Crear cuenta" },
                  { id: "login", label: "Iniciar sesión" },
                  { id: "magic", label: "Sin clave" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => {
                    setTab(item.id);
                    setFeedback(null);
                  }}
                  className={`min-h-[38px] rounded-xl cursor-pointer transition-colors ${
                    tab === item.id ? "bg-kinetic text-white shadow-xs" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
              {tab === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-bold text-ink mb-1">
                    Tu nombre (opcional)
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    maxLength={40}
                    autoComplete="name"
                    placeholder="Ej. Alex"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-border-subtle bg-canvas text-sm text-ink"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-bold text-ink mb-1">
                  Correo electrónico
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-border-subtle bg-canvas text-sm text-ink"
                />
              </div>

              {tab !== "magic" && (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-bold text-ink mb-1">
                    Contraseña
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete={tab === "signup" ? "new-password" : "current-password"}
                    placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-border-subtle bg-canvas text-sm text-ink"
                  />
                </div>
              )}

              {feedback && (
                <div
                  role="status"
                  className={`p-3 rounded-xl text-xs font-semibold border ${
                    feedback.ok
                      ? "bg-recovery-soft border-recovery-border text-recovery"
                      : "bg-caution-soft border-caution-border text-caution"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-2xl bg-kinetic hover:bg-kinetic-hover disabled:opacity-50 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : tab === "magic" ? (
                  <Mail className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Cloud className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {tab === "signup"
                    ? "Crear cuenta gratis y guardar"
                    : tab === "login"
                      ? "Entrar y recuperar progreso"
                      : "Enviar enlace de acceso"}
                </span>
              </button>
            </form>

            <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-2 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-recovery shrink-0" aria-hidden="true" />
                <span>Tu progreso local se sube sin perder nada.</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="font-bold text-ink hover:underline shrink-0 cursor-pointer"
              >
                Ahora no
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
