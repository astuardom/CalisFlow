import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PersistedStateV4 } from "../domain/types";
import {
  fetchCloudState,
  getLocalStateOwnerId,
  pushCloudState,
  resolveCloudStateConflict,
  setLocalStateOwnerId,
} from "../services/cloudSync";
import { getSupabaseClient, isSupabaseConfigured } from "../services/supabaseClient";

export type CloudSyncStatus = "idle" | "syncing" | "synced" | "error";

export const MIN_PASSWORD_LENGTH = 8;

function mapAuthErrorToSpanish(rawMessage: string | undefined, mode: "login" | "signup" | "magic"): string {
  const msg = (rawMessage ?? "").toLowerCase();
  if (
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("security purposes")
  ) {
    return "Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.";
  }
  if (msg.includes("invalid email") || msg.includes("unable to validate email")) {
    return "Ingresa un correo electrónico válido.";
  }
  if (mode === "login") {
    return "No pudimos iniciar sesión. Verifica tu correo, contraseña o si falta confirmar tu cuenta por email.";
  }
  if (mode === "signup") {
    if (msg.includes("already registered") || msg.includes("already exists")) {
      return "Ese correo ya tiene cuenta. Prueba en la pestaña Iniciar sesión.";
    }
    if (msg.includes("signups not allowed") || msg.includes("signup is disabled")) {
      return "El registro con correo está desactivado en este proyecto Supabase.";
    }
    if (msg.includes("password")) {
      return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    }
    return "No se pudo crear la cuenta en este momento. Intenta de nuevo.";
  }
  return "No se pudo enviar el enlace de acceso. Intenta nuevamente en unos segundos.";
}

export interface UseCloudSyncResult {
  isConfigured: boolean;
  user: User | null;
  status: CloudSyncStatus;
  lastSyncedAt: string | null;
  errorMessage: string | null;
  signInWithMagicLink: (email: string) => Promise<{ ok: boolean; message: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  signUpWithPassword: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ ok: boolean; message: string; signedIn?: boolean }>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<boolean>;
}

export function useCloudSync(
  localState: PersistedStateV4,
  onApplyRemoteState: (remote: PersistedStateV4) => void,
  onSignOutClearLocal: () => void
): UseCloudSyncResult {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<CloudSyncStatus>("idle");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const localStateRef = useRef(localState);
  localStateRef.current = localState;

  // Prevents auto-push before initial remote fetch completes & cancels stale in-flight requests
  const syncedUserIdRef = useRef<string | null>(null);
  const lastRemoteAppliedUpdatedAtRef = useRef<string | null>(null);
  const syncEpochRef = useRef(0);

  const syncForUser = useCallback(
    async (targetUser: User, epochAtStart: number): Promise<boolean> => {
      const client = getSupabaseClient();
      if (!client) return false;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return false;
      }

      setStatus("syncing");
      setErrorMessage(null);
      try {
        const remote = await fetchCloudState(client, targetUser.id);
        if (syncEpochRef.current !== epochAtStart) {
          return false;
        }

        const localOwnerUserId = getLocalStateOwnerId();
        const resolution = resolveCloudStateConflict(localStateRef.current, remote, {
          localOwnerUserId,
          targetUserId: targetUser.id,
        });

        setLocalStateOwnerId(targetUser.id);
        syncedUserIdRef.current = targetUser.id;

        if (resolution.winner === "remote" || resolution.winner === "reset") {
          lastRemoteAppliedUpdatedAtRef.current = resolution.state.updatedAt;
          onApplyRemoteState(resolution.state);
        } else if (localStateRef.current.onboardingCompleted) {
          await pushCloudState(client, targetUser.id, localStateRef.current);
          if (syncEpochRef.current !== epochAtStart) {
            return false;
          }
        }

        setStatus("synced");
        setLastSyncedAt(new Date().toISOString());
        return true;
      } catch {
        if (syncEpochRef.current !== epochAtStart) {
          return false;
        }
        setStatus("error");
        setErrorMessage("No se pudo sincronizar con la nube. Tus datos siguen seguros en este dispositivo.");
        return false;
      }
    },
    [onApplyRemoteState]
  );

  // Single auth subscription (Supabase JS v2 emits INITIAL_SESSION) to avoid duplicate initial syncs
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    let active = true;
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;

      if (!nextUser) {
        syncEpochRef.current++;
        syncedUserIdRef.current = null;
        setUser(null);
        setStatus("idle");
        setLastSyncedAt(null);
        setErrorMessage(null);
        return;
      }

      setUser(nextUser);
      if (syncedUserIdRef.current !== nextUser.id) {
        const nextEpoch = ++syncEpochRef.current;
        void syncForUser(nextUser, nextEpoch);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [syncForUser]);

  // Debounced auto-push gated strictly on completed initial sync for current user
  useEffect(() => {
    if (!user || !localState.onboardingCompleted) return;
    if (syncedUserIdRef.current !== user.id) return;
    if (lastRemoteAppliedUpdatedAtRef.current === localState.updatedAt) {
      lastRemoteAppliedUpdatedAtRef.current = null;
      return;
    }

    const client = getSupabaseClient();
    if (!client) return;
    const epochAtSchedule = syncEpochRef.current;

    const timerId = window.setTimeout(() => {
      if (syncEpochRef.current !== epochAtSchedule) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) return;

      setStatus("syncing");
      pushCloudState(client, user.id, localStateRef.current)
        .then(() => {
          if (syncEpochRef.current !== epochAtSchedule) return;
          setLocalStateOwnerId(user.id);
          setStatus("synced");
          setLastSyncedAt(new Date().toISOString());
          setErrorMessage(null);
        })
        .catch(() => {
          if (syncEpochRef.current !== epochAtSchedule) return;
          setStatus("error");
          setErrorMessage("No se pudo guardar en la nube ahora. Se reintentará al sincronizar.");
        });
    }, 1800);

    return () => window.clearTimeout(timerId);
  }, [localState, user]);

  const signInWithMagicLink = useCallback(async (email: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: "El modo en la nube no está activo en este entorno." };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, message: "Ingresa un correo electrónico válido." };
    }
    const { error } = await client.auth.signInWithOtp({
      email: cleanEmail,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) return { ok: false, message: mapAuthErrorToSpanish(error.message, "magic") };
    return {
      ok: true,
      message: "Revisa tu correo: te enviamos un enlace mágico para iniciar sesión.",
    };
  }, []);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, message: "El modo en la nube no está activo en este entorno." };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < MIN_PASSWORD_LENGTH) {
      return {
        ok: false,
        message: `Ingresa tu correo y una contraseña de al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      };
    }
    const { error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) return { ok: false, message: mapAuthErrorToSpanish(error.message, "login") };
    return { ok: true, message: "Sesión iniciada. Sincronizando tu progreso..." };
  }, []);

  const signUpWithPassword = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, message: "El modo en la nube no está activo en este entorno." };
      }
      const cleanEmail = email.trim();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, message: "Ingresa un correo electrónico válido." };
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        return {
          ok: false,
          message: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
        };
      }
      const cleanName = displayName?.trim().slice(0, 40);
      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: cleanName ? { display_name: cleanName } : undefined,
        },
      });
      if (error) return { ok: false, message: mapAuthErrorToSpanish(error.message, "signup") };
      if (data.session) {
        return {
          ok: true,
          signedIn: true,
          message: "¡Cuenta creada! Sesión iniciada y guardando tu progreso...",
        };
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          ok: false,
          message: "Ese correo ya tiene cuenta. Prueba en la pestaña Iniciar sesión.",
        };
      }
      return {
        ok: true,
        signedIn: false,
        message:
          "Cuenta creada. Si tu proyecto Supabase exige confirmar email, revisa tu bandeja o desactiva 'Confirm email' en Supabase.",
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    // Invalidate all in-flight syncs immediately and clear local user data for shared-device privacy
    syncEpochRef.current++;
    syncedUserIdRef.current = null;
    setLocalStateOwnerId(null);

    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }

    setUser(null);
    setStatus("idle");
    setLastSyncedAt(null);
    setErrorMessage(null);
    onSignOutClearLocal();
  }, [onSignOutClearLocal]);

  const syncNow = useCallback(async () => {
    if (!user) return false;
    const epoch = ++syncEpochRef.current;
    return syncForUser(user, epoch);
  }, [syncForUser, user]);

  return {
    isConfigured: isSupabaseConfigured,
    user,
    status,
    lastSyncedAt,
    errorMessage,
    signInWithMagicLink,
    signInWithPassword,
    signUpWithPassword,
    signOut,
    syncNow,
  };
}
