import { formatLiters } from "../domain/hydration";

export type NotificationPermissionState = "granted" | "denied" | "default" | "unsupported";

export function getNotificationPermissionState(): NotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export interface HydrationNotificationPayload {
  amountMl: number;
  timeLabel: string;
  remainingMl: number;
  slotId: string;
}

export async function sendHydrationActivationNotification(payload: {
  dailyGoalMl: number;
  servingMl: number;
  nextTimeLabel?: string;
}): Promise<boolean> {
  if (getNotificationPermissionState() !== "granted") {
    return false;
  }

  const title = "CalisFlow · Avisos de agua activados";
  const nextText = payload.nextTimeLabel
    ? ` Próxima toma: ${payload.nextTimeLabel}.`
    : "";
  const body = `Te avisaremos automáticamente para tomar ${payload.servingMl} cc de agua hasta completar ${formatLiters(payload.dailyGoalMl)} al día.${nextText}`;

  const options: NotificationOptions = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: "calisflow-hydration-activated",
    data: { url: "/?view=hydration" },
  };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return true;
      }
    }

    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function sendHydrationNotification(
  payload: HydrationNotificationPayload
): Promise<boolean> {
  if (getNotificationPermissionState() !== "granted") {
    return false;
  }

  const title = `CalisFlow · Toma ${payload.amountMl} cc de agua`;
  const remainingText =
    payload.remainingMl > 0
      ? `Te faltan ${formatLiters(payload.remainingMl)} para tu meta de hoy.`
      : "¡Ya casi completas tu meta de hidratación!";
  const body = `Tienes que tomar ${payload.amountMl} cc de agua ahora (${payload.timeLabel}). ${remainingText}`;

  const options: NotificationOptions = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: `calisflow-hydration-${payload.slotId}`,
    data: { url: "/?view=hydration", slotId: payload.slotId },
  };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return true;
      }
    }

    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
