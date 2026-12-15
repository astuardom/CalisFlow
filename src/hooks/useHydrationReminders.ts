import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getHydrationSummary, type HydrationSummary } from "../domain/hydration";
import type { HydrationSlot, HydrationState } from "../domain/types";
import { playBeep } from "../services/audio";
import {
  getNotificationPermissionState,
  requestNotificationPermission,
  sendHydrationNotification,
  type NotificationPermissionState,
} from "../services/notifications";

const NOTIFIED_SLOTS_KEY = "calisflow_water_notified_v1";

function readNotifiedKeys(): Set<string> {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_SLOTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveNotifiedKeys(keys: Set<string>): void {
  try {
    const recent = Array.from(keys).slice(-40);
    window.localStorage.setItem(NOTIFIED_SLOTS_KEY, JSON.stringify(recent));
  } catch {
    // Ignore storage errors
  }
}

export interface UseHydrationRemindersResult {
  summary: HydrationSummary;
  permission: NotificationPermissionState;
  activeReminderSlot: HydrationSlot | null;
  enableNotifications: () => Promise<NotificationPermissionState>;
  sendTestNotification: () => Promise<boolean>;
  snoozeActiveReminder: (minutes?: number) => void;
  clearActiveReminder: () => void;
}

export function useHydrationReminders(
  hydration: HydrationState,
  onEnableSetting: (enabled: boolean) => void,
  planReady: boolean = true
): UseHydrationRemindersResult {
  const [now, setNow] = useState<Date>(() => new Date());
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [snoozedUntil, setSnoozedUntil] = useState<number>(0);
  const [dismissedSlotKey, setDismissedSlotKey] = useState<string | null>(null);
  const notifiedRef = useRef<Set<string>>(readNotifiedKeys());

  const summary = useMemo(() => getHydrationSummary(hydration, now), [hydration, now]);

  // Refresh clock every 30s, at the exact minute of the next upcoming slot, and on visibility
  useEffect(() => {
    const tick = () => setNow(new Date());
    const intervalId = window.setInterval(tick, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
        setPermission(getNotificationPermissionState());
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    let nextSlotTimerId: number | undefined;
    if (planReady && hydration.settings.notificationsEnabled) {
      const nextUpcoming = summary.slots.find((slot) => slot.status === "upcoming");
      if (nextUpcoming) {
        const target = new Date(now);
        target.setHours(
          Math.floor(nextUpcoming.minuteOfDay / 60),
          nextUpcoming.minuteOfDay % 60,
          1,
          0
        );
        const delayMs = target.getTime() - Date.now();
        if (delayMs > 0 && delayMs <= 6 * 60 * 60 * 1000) {
          nextSlotTimerId = window.setTimeout(tick, delayMs);
        }
      }
    }

    return () => {
      window.clearInterval(intervalId);
      if (nextSlotTimerId !== undefined) {
        window.clearTimeout(nextSlotTimerId);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hydration.settings.notificationsEnabled, now, planReady, summary.slots]);

  // Trigger browser/PWA notification automatically once the plan is created
  useEffect(() => {
    if (!planReady) return;
    if (!hydration.settings.notificationsEnabled) return;
    if (!summary.dueSlot) return;
    if (Date.now() < snoozedUntil) return;

    const slotKey = `${summary.todayIso}:${summary.dueSlot.id}`;
    if (notifiedRef.current.has(slotKey)) return;

    notifiedRef.current.add(slotKey);
    saveNotifiedKeys(notifiedRef.current);

    void sendHydrationNotification({
      amountMl: summary.dueSlot.amountMl,
      timeLabel: summary.dueSlot.timeLabel,
      remainingMl: summary.remainingMl,
      slotId: summary.dueSlot.id,
    });
    playBeep("tick", true);
  }, [
    hydration.settings.notificationsEnabled,
    planReady,
    snoozedUntil,
    summary.dueSlot,
    summary.remainingMl,
    summary.todayIso,
  ]);

  const activeReminderSlot = useMemo(() => {
    if (!summary.dueSlot) return null;
    if (Date.now() < snoozedUntil) return null;
    const slotKey = `${summary.todayIso}:${summary.dueSlot.id}`;
    if (dismissedSlotKey === slotKey) return null;
    return summary.dueSlot;
  }, [dismissedSlotKey, snoozedUntil, summary.dueSlot, summary.todayIso]);

  const enableNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === "granted") {
      onEnableSetting(true);
    }
    return result;
  }, [onEnableSetting]);

  const sendTestNotification = useCallback(async () => {
    const slot = summary.nextSlot ?? summary.slots[0];
    const amountMl = slot?.amountMl ?? hydration.settings.servingMl;
    const timeLabel = slot?.timeLabel ?? "Ahora";
    return sendHydrationNotification({
      amountMl,
      timeLabel,
      remainingMl: summary.remainingMl,
      slotId: "test",
    });
  }, [hydration.settings.servingMl, summary.nextSlot, summary.remainingMl, summary.slots]);

  const snoozeActiveReminder = useCallback((minutes: number = 15) => {
    setSnoozedUntil(Date.now() + minutes * 60_000);
  }, []);

  const clearActiveReminder = useCallback(() => {
    if (summary.dueSlot) {
      setDismissedSlotKey(`${summary.todayIso}:${summary.dueSlot.id}`);
    }
  }, [summary.dueSlot, summary.todayIso]);

  return {
    summary,
    permission,
    activeReminderSlot,
    enableNotifications,
    sendTestNotification,
    snoozeActiveReminder,
    clearActiveReminder,
  };
}
