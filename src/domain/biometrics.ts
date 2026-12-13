import { BIOMETRIC_LIMITS } from "../data/constants";
import type { BiometricsResult, UserProfile } from "./types";

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function sanitizeBiometricValue(
  field: "age" | "height" | "weight" | "targetWeight",
  value: unknown
): number {
  const limits = BIOMETRIC_LIMITS[field];
  return clampNumber(value, limits.min, limits.max, limits.fallback);
}

export function getBmiCategory(bmi: number): string {
  if (bmi < 18.5) return "Bajo peso";
  if (bmi < 25) return "Peso saludable";
  if (bmi < 30) return "Sobrepeso";
  return "Obesidad";
}

export function calculateBiometrics(profile: UserProfile): BiometricsResult {
  const heightCm = sanitizeBiometricValue("height", profile.height);
  const weightKg = sanitizeBiometricValue("weight", profile.weight);
  const age = sanitizeBiometricValue("age", profile.age);

  const heightMeters = heightCm / 100;
  const bmi = Number((weightKg / (heightMeters * heightMeters)).toFixed(1));

  const genderOffset = profile.gender === "male" ? 5 : -161;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + genderOffset;

  const activityMultipliers: Record<UserProfile["activity"], number> = {
    sedentary: 1.2,
    light: 1.375,
    active: 1.55,
    physical: 1.725,
  };
  const multiplier = activityMultipliers[profile.activity] ?? 1.2;

  let tdee = Math.round(bmr * multiplier);
  if (profile.goal === "weight_loss") tdee -= 350;
  else if (profile.goal === "muscle") tdee += 250;

  let recovery = 88;
  if (profile.sleep === "under_6") recovery -= 18;
  else if (profile.sleep === "6_7") recovery -= 6;

  if (profile.smoking === "daily") recovery -= 14;
  else if (profile.smoking === "occasional") recovery -= 6;

  if (profile.alcohol === "frequent") recovery -= 12;
  else if (profile.alcohol === "occasional") recovery -= 4;

  recovery = Math.max(42, Math.min(98, recovery));

  const recommendedRest = recovery < 65 ? 50 : recovery < 80 ? 40 : 30;

  return {
    bmi,
    bmiCategory: getBmiCategory(bmi),
    calories: Math.max(1300, tdee),
    recovery,
    recommendedRest,
  };
}
