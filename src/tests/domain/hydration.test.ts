import { describe, expect, it } from "vitest";
import {
  buildHydrationSchedule,
  calculateRecommendedWater,
  createDefaultHydrationState,
  getHydrationSummary,
  markNextHydrationSlotDone,
  toggleHydrationSlotForDate,
} from "../../domain/hydration";
import { createDefaultProfile } from "../../domain/profileRules";
import { buildHydrationIcsContent } from "../../services/calendarExport";

describe("hydration schedule and daily tracking", () => {
  it("divides 3000 ml into 10 servings of 300 cc across the active day", () => {
    const state = createDefaultHydrationState();
    const morning = new Date(2026, 11, 13, 10, 0);
    const slots = buildHydrationSchedule(state.settings, [], morning);

    expect(slots).toHaveLength(10);
    expect(slots.every((s) => s.amountMl === 300)).toBe(true);
    expect(slots.reduce((sum, s) => sum + s.amountMl, 0)).toBe(3000);
    expect(slots[0].timeLabel).toBe("08:00");
    expect(slots[slots.length - 1].timeLabel).toBe("22:00");
    // At 10:00, 08:00 and 09:35 slots are due while later slots are upcoming
    expect(slots[0].status).toBe("due");
    expect(slots[slots.length - 1].status).toBe("upcoming");
  });

  it("handles non-divisible goals accurately and sums up to the exact target", () => {
    const slots = buildHydrationSchedule(
      { dailyGoalMl: 2500, servingMl: 300, startHour: 8, endHour: 22, notificationsEnabled: false },
      [],
      new Date(2026, 11, 13, 7, 0)
    );

    expect(slots).toHaveLength(9);
    expect(slots[slots.length - 1].amountMl).toBe(100);
    expect(slots.reduce((sum, s) => sum + s.amountMl, 0)).toBe(2500);
  });

  it("tracks completed slots per day and resets automatically on the next day", () => {
    const day1 = new Date(2026, 11, 13, 11, 0);
    const day2 = new Date(2026, 11, 14, 9, 0);

    let state = createDefaultHydrationState();
    const res = markNextHydrationSlotDone(state, day1);
    state = res.state;
    state = toggleHydrationSlotForDate(state, "water-2", day1);

    const summaryDay1 = getHydrationSummary(state, day1);
    expect(summaryDay1.consumedMl).toBe(600);
    expect(summaryDay1.remainingMl).toBe(2400);
    expect(summaryDay1.completedCount).toBe(2);

    const summaryDay2 = getHydrationSummary(state, day2);
    expect(summaryDay2.consumedMl).toBe(0);
    expect(summaryDay2.completedCount).toBe(0);
  });

  it("generates daily .ics hydration reminders with VALARM alerts", () => {
    const state = createDefaultHydrationState();
    const ics = buildHydrationIcsContent(state.settings);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("SUMMARY:Tomar 300 cc de agua (CalisFlow)");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("RRULE:FREQ=DAILY;COUNT=30");
  });

  it("calculates personalized water target from weight, gender, activity, session duration, and goal", () => {
    const base = createDefaultProfile();
    const lightFemale = calculateRecommendedWater({
      ...base,
      gender: "female",
      weight: 56,
      activity: "sedentary",
      sessionMinutes: 15,
      goal: "mobility",
      alcohol: "never",
    });
    const heavyActiveMale = calculateRecommendedWater({
      ...base,
      gender: "male",
      weight: 95,
      activity: "physical",
      sessionMinutes: 45,
      goal: "weight_loss",
      alcohol: "occasional",
    });

    expect(lightFemale.dailyGoalMl).toBeLessThan(2200);
    expect(heavyActiveMale.dailyGoalMl).toBeGreaterThanOrEqual(4000);
    expect(heavyActiveMale.dailyGoalMl).toBeLessThanOrEqual(5000);
  });

  it("enables automatic hydration notifications by default for new plans", () => {
    const state = createDefaultHydrationState();
    expect(state.settings.notificationsEnabled).toBe(true);
  });
});
