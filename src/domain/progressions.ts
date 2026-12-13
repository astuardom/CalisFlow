import { isContraindicatedForInjuries } from "./injuryRules";
import { buildSearchableText } from "./textUtils";
import type { Exercise, InjuryType } from "./types";

const EASY_KEYWORDS = [
  "wall",
  "pared",
  "incline",
  "inclinad",
  "knee",
  "rodilla",
  "assisted",
  "asistid",
  "march",
  "modified",
  "dead-bug",
  "bird-dog",
  "glute-bridge",
  "puente",
  "negative",
  "negativ",
  "half",
  "media",
];

const HARD_KEYWORDS = [
  "diamond",
  "diamante",
  "pike",
  "pica",
  "decline",
  "declinad",
  "bulgarian",
  "bulgara",
  "single-leg",
  "una pierna",
  "pistol",
  "archer",
  "arquero",
  "explosive",
  "clap",
  "plyo",
  "jump",
  "salto",
  "handstand",
  "pino",
  "muscle-up",
  "one-arm",
  "hollow",
  "l-sit",
  "chin-up",
  "pull-up",
  "dominada",
  "dip",
  "fondo",
];

export function scoreExerciseDifficulty(exercise: Exercise): number {
  const text = buildSearchableText(exercise.name, exercise.slug);
  let score = 50;

  for (const kw of EASY_KEYWORDS) {
    if (text.includes(kw)) score -= 18;
  }
  for (const kw of HARD_KEYWORDS) {
    if (text.includes(kw)) score += 20;
  }
  return Math.max(10, Math.min(100, score));
}

export function findProgressionVariant(
  current: Exercise,
  direction: "easier" | "harder",
  pool: Exercise[],
  excludedIds: string[],
  injuries: InjuryType[]
): Exercise | null {
  const excluded = new Set(excludedIds.map(String));
  const currentScore = scoreExerciseDifficulty(current);

  const sameMuscle = pool.filter(
    (ex) =>
      ex.muscle === current.muscle &&
      !excluded.has(String(ex.id)) &&
      !isContraindicatedForInjuries(ex, injuries)
  );

  if (sameMuscle.length === 0) return null;

  const scored = sameMuscle
    .map((ex) => ({ ex, score: scoreExerciseDifficulty(ex) }))
    .sort((a, b) => a.score - b.score);

  if (direction === "easier") {
    const strictlyEasier = scored.filter((item) => item.score < currentScore);
    if (strictlyEasier.length > 0) {
      return strictlyEasier[strictlyEasier.length - 1].ex;
    }
    return scored[0].ex;
  }

  const strictlyHarder = scored.filter((item) => item.score > currentScore);
  if (strictlyHarder.length > 0) {
    return strictlyHarder[0].ex;
  }
  return scored[scored.length - 1].ex;
}
