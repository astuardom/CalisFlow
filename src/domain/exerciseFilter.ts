import { BANNED_PATTERNS } from "../data/constants";
import { buildSearchableText, normalizeText } from "./textUtils";
import type { EquipmentType, Exercise, LevelType } from "./types";

const ELEVATED_SUPPORT_PATTERN =
  /\b(bench-?dip|bulgarian|step-?up|box-?jump|bulgara|en banco|escalon|silla|elevated push|flexion inclinada|flexion declinada)\b/;

const INVERTED_ROW_PATTERN = /\b(inverted-?row|australian|remo invertido)\b/;

const PULLUP_BAR_PATTERN =
  /\b(pull-?up|chin-?up|hanging|pullup|chinup|dominada|colgado|colgada|en barra|suspension|dead hang)\b/;

const PARALLEL_BARS_PATTERN = /\b(parallel|dip-?station|paralelas|estacion de fondos)\b/;

const WALL_REQUIRED_PATTERN = /\b(wall-?sit|wall-?angel|wall-?walk|en pared|contra la pared)\b/;

const TOWEL_REQUIRED_PATTERN = /\b(towel|toalla|slider|deslizante)\b/;

const ADVANCED_ONLY_PATTERN = /\b(planche|muscle-?up|one-?arm|handstand-?push|human flag|front lever)\b/;

export function isStrictCalisthenicsNoMachine(exercise: Exercise, allowBands: boolean): boolean {
  if (!exercise || !exercise.id || !exercise.name) return false;

  const eq = normalizeText(exercise.equipment);
  const allowedEquipment = allowBands ? ["bodyweight", "band"] : ["bodyweight"];
  if (!allowedEquipment.includes(eq)) return false;

  const text = buildSearchableText(
    exercise.name,
    exercise.slug,
    ...(exercise.instructions ?? [])
  );

  return !BANNED_PATTERNS.some((pattern) => pattern.test(text));
}

export function filterByUserEquipment(
  exercises: Exercise[],
  userEquip: EquipmentType[],
  level: LevelType
): Exercise[] {
  const equipList: EquipmentType[] =
    Array.isArray(userEquip) && userEquip.length > 0 ? userEquip : ["floor"];

  const hasPullupBar = equipList.includes("pullup_bar");
  const hasDipBars = equipList.includes("dip_bars");
  const hasBands = equipList.includes("bands");
  const hasChair = equipList.includes("chair");
  const hasTable = equipList.includes("table");
  const hasWall = equipList.includes("wall");
  const hasTowel = equipList.includes("towel_backpack");

  return (exercises ?? []).filter((ex) => {
    if (!isStrictCalisthenicsNoMachine(ex, hasBands)) return false;

    const combined = buildSearchableText(ex.name, ex.slug);

    if (!hasBands && (normalizeText(ex.equipment) === "band" || /\b(banda|band)\b/.test(combined))) {
      return false;
    }

    if (ELEVATED_SUPPORT_PATTERN.test(combined) && !hasChair && !hasDipBars) {
      return false;
    }

    const isInvertedRow = INVERTED_ROW_PATTERN.test(combined);
    if (isInvertedRow && !hasPullupBar && !hasTable) {
      return false;
    }

    if (!hasPullupBar && !isInvertedRow && PULLUP_BAR_PATTERN.test(combined)) {
      return false;
    }

    if (!hasDipBars && PARALLEL_BARS_PATTERN.test(combined)) {
      return false;
    }

    if (!hasWall && WALL_REQUIRED_PATTERN.test(combined)) {
      return false;
    }

    if (!hasTowel && TOWEL_REQUIRED_PATTERN.test(combined)) {
      return false;
    }

    if (level === "beginner" && ADVANCED_ONLY_PATTERN.test(combined)) {
      return false;
    }

    return true;
  });
}

export function filterLibraryExercises(
  pool: Exercise[],
  muscleFilter: string,
  searchQuery: string
): Exercise[] {
  const normalizedQuery = normalizeText(searchQuery.trim());
  return pool.filter((ex) => {
    const matchesMuscle = muscleFilter === "all" || ex.muscle === muscleFilter;
    if (!matchesMuscle) return false;
    if (!normalizedQuery) return true;
    const searchable = buildSearchableText(ex.name, ex.slug, ex.muscle);
    return searchable.includes(normalizedQuery);
  });
}
