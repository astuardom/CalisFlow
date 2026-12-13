import { buildSearchableText } from "./textUtils";
import type { Exercise, InjuryType } from "./types";

interface InjuryRule {
  injury: Exclude<InjuryType, "none">;
  matches: (ex: Exercise, text: string) => boolean;
  contraindicated: (ex: Exercise, text: string) => boolean;
  warning: string;
}

const INJURY_RULES: InjuryRule[] = [
  {
    injury: "wrists",
    matches: (_ex, text) =>
      /\b(push-?up|flexion|plank|plancha|handstand|pino|burpee|mountain climber)\b/.test(text),
    contraindicated: (_ex, text) => /\b(handstand|pino|clapping|plyo|explosiv)\b/.test(text),
    warning:
      "Cuidado muñecas: apóyate sobre los puños cerrados, antebrazos o una superficie elevada estable.",
  },
  {
    injury: "shoulders",
    matches: (ex, text) =>
      ex.muscle === "delts" || /\b(dip|fondo|pike|pica|handstand|pino|hombro)\b/.test(text),
    contraindicated: (_ex, text) => /\b(dip|fondo|handstand|pino|behind the neck)\b/.test(text),
    warning:
      "Cuidado hombros: reduce la profundidad de bajada, mantén codos a 45° y evita encoger el cuello.",
  },
  {
    injury: "lower_back",
    matches: (ex, text) =>
      ex.muscle === "abs" ||
      ex.muscle === "spine" ||
      /\b(crunch|sit-?up|leg-?raise|elevacion de piernas|lumbar|superman)\b/.test(text),
    contraindicated: (_ex, text) => /\b(sit-?up|v-?up|dragon flag|superman intenso)\b/.test(text),
    warning:
      "Cuidado lumbar: presiona suavemente la zona lumbar contra el suelo y evita arquear la espalda baja.",
  },
  {
    injury: "knees",
    matches: (ex, text) =>
      ex.bodyPart === "legs" ||
      ex.muscle === "quads" ||
      /\b(squat|sentadilla|lunge|zancada|jump|salto|burpee|plyo)\b/.test(text),
    contraindicated: (_ex, text) =>
      /\b(jump|salto|jumping|plyo|box-?jump|burpee|sissy|pistol)\b/.test(text),
    warning:
      "Cuidado rodillas: controla la bajada sin rebotes, evita impactos y alinea la rodilla con la punta del pie.",
  },
];

export function getInjuryWarning(exercise: Exercise, injuries: InjuryType[]): string | null {
  if (!Array.isArray(injuries) || injuries.length === 0 || injuries.includes("none")) {
    return null;
  }
  const text = buildSearchableText(exercise.slug, exercise.name);
  for (const rule of INJURY_RULES) {
    if (injuries.includes(rule.injury) && rule.matches(exercise, text)) {
      return rule.warning;
    }
  }
  return null;
}

export function isContraindicatedForInjuries(exercise: Exercise, injuries: InjuryType[]): boolean {
  if (!Array.isArray(injuries) || injuries.length === 0 || injuries.includes("none")) {
    return false;
  }
  const text = buildSearchableText(exercise.slug, exercise.name);
  return INJURY_RULES.some(
    (rule) => injuries.includes(rule.injury) && rule.contraindicated(exercise, text)
  );
}
