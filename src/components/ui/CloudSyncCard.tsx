import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { MIN_PASSWORD_LENGTH, type UseCloudSyncResult } from "../../hooks/useCloudSync";

interface CloudSyncCardProps {
  cloud: UseCloudSyncResult;
  onNotify: (message: string) => void;
}

export function CloudSyncCard({ cloud, onNotify }: CloudSyncCardProps) {
  const [authMode, setAuthMode] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!cloud.isConfigured) {
    return (
      <section className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-canvas border border-border-subtle text-ink-muted flex items-center justify-center shrink-0">
            <CloudOff className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-ink">
              Sincronización en la nube (Supabase)
            </h2>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">
              {import.meta.env.DEV ? (
                <>
                  CalisFlow está funcionando en modo local. Para activar sincronización en
                  desarrollo, agrega <code className="font-telemetry">VITE_SUPABASE_URL</code> y{" "}
                  <code className="font-telemetry">VITE_SUPABASE_ANON_KEY</code> en{" "}
                  <code className="font-telemetry">.env.local</code>.
                </>
              ) : (
                <>
                  CalisFlow está funcionando en modo local/offline. Tus datos siguen guardándose de
                  forma segura en este dispositivo y puedes exportarlos como respaldo JSON.
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (cloud.user) {
    return (
      <section className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-recovery-soft border border-recovery-border text-recovery flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-ink">Nube conectada (Supabase)</h2>
              <div className="text-xs text-ink-muted truncate mt-0.5">{cloud.user.email}</div>
              <div className="text-xs mt-1 inline-flex items-center gap-1.5 font-semibold">
                {cloud.status === "syncing" ? (
                  <span className="text-kinetic inline-flex items-center gap-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    Sincronizando...
                  </span>
                ) : cloud.status === "error" ? (
                  <span className="text-caution">
                    Error: {cloud.errorMessage ?? "reintenta en un momento"}
                  </span>
                ) : (
                  <span className="text-recovery inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Sincronizado{" "}
                    {cloud.lastSyncedAt
                      ? `(${new Date(cloud.lastSyncedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })})`
                      : ""}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={cloud.status === "syncing"}
              onClick={async () => {
                const ok = await cloud.syncNow();
                onNotify(ok ? "Progreso sincronizado con la nube." : "No se pudo sincronizar.");
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-xs font-bold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sincronizar</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                await cloud.signOut();
                onNotify("Sesión cerrada y datos locales limpiados de este dispositivo.");
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-canvas border border-border-subtle hover:border-kinetic text-xs font-bold text-ink-muted hover:text-kinetic inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleSubmit = async (event: FormEvent, isRegister: boolean = false) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      onNotify("Ingresa un correo electrónico válido.");
      return;
    }
    if (authMode === "password" && password.length < MIN_PASSWORD_LENGTH) {
      onNotify(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }
    setSubmitting(true);
    try {
      const res =
        authMode === "magic"
          ? await cloud.signInWithMagicLink(email)
          : isRegister
            ? await cloud.signUpWithPassword(email, password)
            : await cloud.signInWithPassword(email, password);
      onNotify(res.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-surface rounded-3xl p-5 sm:p-6 border border-border-subtle space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-kinetic-soft border border-kinetic-border text-kinetic flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-ink">
              Guardar progreso en la nube (opcional)
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Sincroniza tu plan, hidratación, rachas y habilidades entre tu móvil y PC.
            </p>
          </div>
        </div>
      </div>

      <div className="inline-flex p-1 rounded-xl bg-canvas border border-border-subtle text-xs font-bold">
        <button
          type="button"
          onClick={() => setAuthMode("magic")}
          className={`min-h-[34px] px-3 rounded-lg cursor-pointer transition-colors ${
            authMode === "magic" ? "bg-ink text-volt" : "text-ink-muted"
          }`}
        >
          Enlace por correo
        </button>
        <button
          type="button"
          onClick={() => setAuthMode("password")}
          className={`min-h-[34px] px-3 rounded-lg cursor-pointer transition-colors ${
            authMode === "password" ? "bg-ink text-volt" : "text-ink-muted"
          }`}
        >
          Correo y contraseña
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e, false)} className="space-y-3">
        <div>
          <label htmlFor="cloud-email" className="sr-only">
            Correo electrónico
          </label>
          <input
            id="cloud-email"
            type="email"
            required
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-subtle bg-canvas text-sm text-ink"
          />
        </div>

        {authMode === "password" && (
          <div>
            <label htmlFor="cloud-password" className="sr-only">
              Contraseña
            </label>
            <input
              id="cloud-password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              placeholder={`Contraseña (mín. ${MIN_PASSWORD_LENGTH} caracteres)`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-subtle bg-canvas text-sm text-ink"
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-ink hover:bg-obsidian-card text-volt font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>
              {authMode === "magic" ? "Enviar enlace mágico" : "Iniciar sesión"}
            </span>
          </button>

          {authMode === "password" && (
            <button
              type="button"
              disabled={submitting}
              onClick={(e) => void handleSubmit(e, true)}
              className="min-h-[44px] px-4 rounded-xl bg-canvas border border-border-subtle hover:border-ink text-ink font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              Crear cuenta
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
