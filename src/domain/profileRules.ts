import type { EquipmentType, InjuryType, UserProfile } from "./types";

export function createDefaultProfile(): UserProfile {
  return {
    goal: "toning",
    level: "beginner",
    gender: "male",
    age: 28,
    height: 175,
    weight: 76,
    targetWeight: 72,
    activity: "sedentary",
    sleep: "6_7",
    smoking: "no",
    alcohol: "occasional",
    injuries: ["none"],
    daysPerWeek: 4,
    sessionMinutes: 25,
    equipment: ["floor"],
    trainingStyle: "hybrid",
    autoFlow: true,
    voiceEnabled: true,
    includeWarmup: true,
    includeCooldown: true,
  };
}

export function toggleInjuryOption(current: InjuryType[], value: InjuryType): InjuryType[] {
  if (value === "none") return ["none"];
  const withoutNone = current.filter((item) => item !== "none");
  const next = withoutNone.includes(value)
    ? withoutNone.filter((item) => item !== value)
    : [...withoutNone, value];
  return next.length > 0 ? next : ["none"];
}

export function toggleEquipmentOption(
  current: EquipmentType[],
  value: EquipmentType
): EquipmentType[] {
  if (value === "floor") return ["floor"];
  const withoutFloor = current.filter((item) => item !== "floor");
  const next = withoutFloor.includes(value)
    ? withoutFloor.filter((item) => item !== value)
    : [...withoutFloor, value];
  return next.length > 0 ? next : ["floor"];
}

export function clampDayIndex(index: number, daysPerWeek: number): number {
  const maxIndex = Math.max(0, daysPerWeek - 1);
  if (!Number.isFinite(index) || index < 0) return 0;
  return Math.min(index, maxIndex);
}
