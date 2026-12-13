export const CATALOG_TAG = "v1.1.0";
export const API_BASE = `https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@${CATALOG_TAG}`;
export const RAW_BASE = `https://raw.githubusercontent.com/JahelCuadrado/ExerciseGymGifsDB/${CATALOG_TAG}`;

export const MUSCLE_LABELS: Record<string, string> = {
  pectorals: "Pectorales",
  triceps: "Tríceps",
  biceps: "Bíceps",
  delts: "Hombros",
  lats: "Dorsales (Espalda)",
  "upper-back": "Espalda Alta",
  traps: "Trapecios",
  abs: "Abdomen / Core",
  quads: "Cuádriceps",
  hamstrings: "Isquiotibiales",
  glutes: "Glúteos",
  calves: "Pantorrillas",
  adductors: "Aductores",
  abductors: "Abductores",
  forearms: "Antebrazos",
  cardio: "Cardio / Resistencia",
  spine: "Zona Lumbar",
  "serratus-anterior": "Serrato",
  "levator-scapulae": "Cuello / Escápula",
};

export const MUSCLE_FALLBACK_MAP: Record<string, string[]> = {
  pectorals: ["triceps", "delts", "abs"],
  triceps: ["pectorals", "delts"],
  delts: ["upper-back", "pectorals", "triceps"],
  lats: ["upper-back", "spine", "biceps"],
  "upper-back": ["spine", "lats", "delts"],
  biceps: ["lats", "upper-back", "forearms"],
  abs: ["spine", "cardio", "glutes"],
  spine: ["glutes", "abs", "upper-back"],
  quads: ["glutes", "hamstrings", "cardio"],
  glutes: ["hamstrings", "quads", "spine"],
  hamstrings: ["glutes", "quads", "calves"],
  calves: ["quads", "glutes", "cardio"],
  cardio: ["quads", "abs", "glutes"],
};

export const BANNED_PATTERNS: RegExp[] = [
  /\bmachine\b/,
  /\bmaquina\b/,
  /\bcable\b/,
  /\bpolea\b/,
  /\bbarbell\b/,
  /\bbarra olimpica\b/,
  /\bdumbbell\b/,
  /\bmancuerna\b/,
  /\bkettlebell\b/,
  /\bpesa rusa\b/,
  /\bsmith\b/,
  /\blever\b/,
  /\bpalanca\b/,
  /\bprensa\b/,
  /\bleg press\b/,
  /\blat pulldown\b/,
  /\bjalon\b/,
  /\bpec deck\b/,
  /\bhack squat\b/,
  /\bfitball\b/,
  /\bswiss ball\b/,
  /\bstability ball\b/,
  /\bmedicine ball\b/,
  /\bbosu\b/,
  /\bpelota\b/,
  /\bbalon\b/,
  /\broller\b/,
  /\brodillo\b/,
  /\bab wheel\b/,
  /\brueda abdominal\b/,
  /\btrx\b/,
  /\bgymnastic rings?\b/,
  /\brings?\b/,
  /\banillas?\b/,
  /\btreadmill\b/,
  /\bcinta de correr\b/,
  /\belliptical\b/,
  /\beliptica\b/,
  /\bergometer\b/,
  /\bremo ergometro\b/,
  /\bsled\b/,
  /\btrineo\b/,
  /\blandmine\b/,
  /\bez-bar\b/,
  /\bbarra z\b/,
  /\btrap bar\b/,
  /\bhyperextension\b/,
  /\bhiperextension\b/,
  /\b45 degree\b/,
  /\broman chair\b/,
  /\bsilla romana\b/,
  /\bcaptains? chair\b/,
  /\bsilla del capitan\b/,
  /\bdeclined? bench\b/,
  /\bbanco declinado\b/,
  /\bpreacher\b/,
  /\bscott\b/,
  /\bglute ham\b/,
  /\bghd\b/,
];

export interface DayTemplate {
  title: string;
  focus: string;
  muscles: string[];
}

export const DAY_TEMPLATES: DayTemplate[] = [
  {
    title: "Empuje Superior y Core",
    focus: "Pecho, hombros, tríceps y abdomen",
    muscles: ["pectorals", "delts", "triceps", "abs", "pectorals", "spine"],
  },
  {
    title: "Piernas y Glúteos en Casa",
    focus: "Cuádriceps, isquios, glúteos y pantorrillas",
    muscles: ["quads", "glutes", "hamstrings", "calves", "quads", "abs"],
  },
  {
    title: "Espalda, Postura y Brazos",
    focus: "Dorsales, espalda alta, bíceps y control escapular",
    muscles: ["lats", "upper-back", "biceps", "spine", "abs", "delts"],
  },
  {
    title: "Full Body Metabólico",
    focus: "Resistencia cardiovascular y fuerza global",
    muscles: ["cardio", "quads", "pectorals", "abs", "glutes", "cardio"],
  },
  {
    title: "Core de Acero y Movilidad",
    focus: "Abdomen profundo, zona lumbar y estabilidad",
    muscles: ["abs", "spine", "glutes", "delts", "hamstrings", "upper-back"],
  },
  {
    title: "Potencia y Control Corporal",
    focus: "Tren superior, tren inferior y equilibrio",
    muscles: ["pectorals", "quads", "triceps", "cardio", "lats", "abs"],
  },
];

export const BIOMETRIC_LIMITS = {
  age: { min: 14, max: 90, fallback: 28 },
  height: { min: 130, max: 220, fallback: 175 },
  weight: { min: 35, max: 220, fallback: 76 },
  targetWeight: { min: 35, max: 220, fallback: 72 },
  daysPerWeek: { min: 3, max: 6, fallback: 4 },
  sessionMinutes: { allowed: [15, 25, 35, 45] as const, fallback: 25 },
};
