import { useCallback, useEffect, useRef, useState } from "react";
import {
  isIosSafariDevice,
  isRunningStandalone,
  registerServiceWorker,
  type BeforeInstallPromptEvent,
} from "../services/pwa";

const INSTALL_DISMISSED_KEY = "calisflow_pwa_dismissed_v1";

export interface UsePwaResult {
  isStandalone: boolean;
  isOffline: boolean;
  canPromptInstall: boolean;
  isIosInstallHintAvailable: boolean;
  showIosGuide: boolean;
  updateAvailable: boolean;
  installDismissed: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "ios-guide" | "unavailable">;
  dismissInstallBanner: () => void;
  closeIosGuide: () => void;
  applyUpdate: () => void;
}

export function usePwa(): UsePwaResult {
  const [isStandalone, setIsStandalone] = useState<boolean>(() => isRunningStandalone());
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [installDismissed, setInstallDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(INSTALL_DISMISSED_KEY) === "1";
    } catch {
      return false;
    }
  });

  const waitingRegRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    const cleanupSw = registerServiceWorker((registration) => {
      waitingRegRef.current = registration;
      setUpdateAvailable(true);
    });

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowIosGuide(false);
    };

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      cleanupSw();
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const isIosInstallHintAvailable = !isStandalone && isIosSafariDevice();
  const canPromptInstall = !isStandalone && (Boolean(deferredPrompt) || isIosInstallHintAvailable);

  const promptInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        setIsStandalone(true);
      }
      return outcome;
    }

    if (isIosInstallHintAvailable) {
      setShowIosGuide(true);
      return "ios-guide";
    }

    return "unavailable";
  }, [deferredPrompt, isIosInstallHintAvailable]);

  const dismissInstallBanner = useCallback(() => {
    setInstallDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const closeIosGuide = useCallback(() => {
    setShowIosGuide(false);
  }, []);

  const applyUpdate = useCallback(() => {
    const waiting = waitingRegRef.current?.waiting;
    if (!waiting) {
      window.location.reload();
      return;
    }
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        window.location.reload();
      },
      { once: true }
    );
    waiting.postMessage({ type: "SKIP_WAITING" });
  }, []);

  return {
    isStandalone,
    isOffline,
    canPromptInstall,
    isIosInstallHintAvailable,
    showIosGuide,
    updateAvailable,
    installDismissed,
    promptInstall,
    dismissInstallBanner,
    closeIosGuide,
    applyUpdate,
  };
}
