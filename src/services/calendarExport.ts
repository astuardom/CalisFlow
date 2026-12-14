import { buildHydrationSchedule, formatLiters } from "../domain/hydration";
import type { HydrationSettings, UserProfile } from "../domain/types";

const WEEKLY_SCHEDULES: Record<number, string[]> = {
  3: ["MO", "WE", "FR"],
  4: ["MO", "TU", "TH", "FR"],
  5: ["MO", "TU", "WE", "FR", "SA"],
  6: ["MO", "TU", "WE", "TH", "FR", "SA"],
};

// RFC 5545 text escaping & CRLF stripping to prevent iCalendar property injection
export function escapeIcsText(value: string): string {
  return value
    .replace(/[\r\n\x00-\x1f\x7f]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function buildCalendarIcsContent(profile: UserProfile, startHour: number = 19): string {
  const safeHour = Math.max(0, Math.min(23, Math.round(Number(startHour) || 19)));
  const byDays = WEEKLY_SCHEDULES[profile.daysPerWeek] ?? WEEKLY_SCHEDULES[4];
  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    safeHour,
    0,
    0
  );
  const end = new Date(start.getTime() + profile.sessionMinutes * 60_000);

  const summary = escapeIcsText("Entrenamiento CalisFlow en Casa");
  const description = escapeIcsText(
    `Sesión guiada de calistenia (${profile.sessionMinutes} min · modo ${profile.trainingStyle}). Abre CalisFlow para entrenar con temporizador manos libres.`
  );

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CalisFlow//Plan de Calistenia en Casa//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:calisflow-plan-${now.getTime()}@calisflow.app`,
    `DTSTAMP:${formatIcsUtc(now)}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `RRULE:FREQ=WEEKLY;COUNT=${profile.daysPerWeek * 4};BYDAY=${byDays.join(",")}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadCalendarIcs(profile: UserProfile): void {
  const content = buildCalendarIcsContent(profile);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "calisflow-plan-4-semanas.ics";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildHydrationIcsContent(settings: HydrationSettings): string {
  const slots = buildHydrationSchedule(settings, []);
  const now = new Date();
  const baseYear = now.getFullYear();
  const baseMonth = now.getMonth();
  const baseDay = now.getDate();

  const events = slots.flatMap((slot) => {
    const hours = Math.floor(slot.minuteOfDay / 60);
    const minutes = slot.minuteOfDay % 60;
    const start = new Date(baseYear, baseMonth, baseDay, hours, minutes, 0);
    const end = new Date(start.getTime() + 5 * 60_000);
    const summary = escapeIcsText(`Tomar ${slot.amountMl} cc de agua (CalisFlow)`);
    const desc = escapeIcsText(
      `Tienes que tomar ${slot.amountMl} cc de agua ahora. Meta diaria: ${formatLiters(settings.dailyGoalMl)}.`
    );

    return [
      "BEGIN:VEVENT",
      `UID:calisflow-water-${slot.id}-${now.getTime()}@calisflow.app`,
      `DTSTAMP:${formatIcsUtc(now)}`,
      `DTSTART:${formatIcsUtc(start)}`,
      `DTEND:${formatIcsUtc(end)}`,
      "RRULE:FREQ=DAILY;COUNT=30",
      `SUMMARY:${summary}`,
      `DESCRIPTION:${desc}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Tienes que tomar ${slot.amountMl} cc de agua ahora`)}`,
      "END:VALARM",
      "END:VEVENT",
    ];
  });

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CalisFlow//Recordatorios de Hidratacion//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ];

  return `${lines.join("\r\n")}\r\n`;
}

export function downloadHydrationIcs(settings: HydrationSettings): void {
  const content = buildHydrationIcsContent(settings);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "calisflow-hidratacion-diaria.ics";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
