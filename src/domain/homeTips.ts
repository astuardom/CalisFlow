import { buildSearchableText } from "./textUtils";
import type { EquipmentType, Exercise } from "./types";

const FLOOR_ONLY_ALTERNATIVES: Record<string, string> = {
  abs: "En suelo: realiza este ejercicio sobre una colchoneta o toalla manteniendo el lumbar estable.",
  spine: "En suelo: realiza elevaciones suaves boca abajo (Superman) o Bird-Dog controlando cada pausa.",
  pectorals: "En suelo: ajusta la intensidad apoyando rodillas si necesitas menos carga en el empuje.",
  triceps: "En suelo: junta las manos en flexiones cerradas o diamante manteniendo los codos pegados.",
  lats: "En suelo: realiza tracciones Superman llevando los codos hacia las costillas y apretando escápulas.",
  "upper-back": "En suelo: haz ángeles escapulares boca abajo despegando ligeramente los brazos del piso.",
  biceps: "En suelo: genera tensión controlada en isométricos o remos con tracción voluntaria.",
  quads: "En suelo: realiza sentadillas libres o zancadas atrás con bajada lenta de 3 segundos.",
  hamstrings: "En suelo: ejecuta puente de glúteos con caminata de talones manteniendo la cadera arriba.",
  glutes: "En suelo: haz puentes de glúteos o patadas en cuatro apoyos apretando 1 segundo arriba.",
  calves: "En casa: elevaciones de talones de pie controlando la subida y bajada lenta.",
  cardio: "En suelo: mantén pisada suave y ritmo constante para proteger tus articulaciones.",
};

export function getHomePropTip(exercise: Exercise, userEquip: EquipmentType[]): string {
  const equipList = Array.isArray(userEquip) && userEquip.length > 0 ? userEquip : ["floor"];
  const hasChair = equipList.includes("chair");
  const hasWall = equipList.includes("wall");
  const hasTowel = equipList.includes("towel_backpack");
  const hasTable = equipList.includes("table");
  const hasPullupBar = equipList.includes("pullup_bar");
  const hasBands = equipList.includes("bands");

  const text = buildSearchableText(exercise.slug, exercise.name);

  if (/\b(side-?bend|inclinacion lateral|hiperextension)\b/.test(text)) {
    return "Adaptación en casa: ejecútalo tumbado de lado o boca abajo en colchoneta para proteger la espalda.";
  }

  if (
    hasChair &&
    /\b(bench|dip|step|incline|decline|bulgarian|banco|fondo|inclinad|declinad|bulgara|escalon)\b/.test(
      text
    )
  ) {
    return "Con tu silla: apóyala firmemente contra la pared antes de cargar peso para evitar deslizamientos.";
  }

  if (hasWall && /\b(wall|handstand|calf|pared|gemelo|isometric)\b/.test(text)) {
    return "Con tu pared: usa una superficie despejada y calzado antideslizante para máxima estabilidad.";
  }

  if (
    hasTable &&
    (exercise.bodyPart === "back" || /\b(inverted-?row|australian|remo invertido)\b/.test(text))
  ) {
    return "Con tu mesa: comprueba antes que sea sólida y estable; coloca tu peso centrado bajo la estructura.";
  }

  if (
    hasTowel &&
    (exercise.bodyPart === "back" ||
      exercise.bodyPart === "legs" ||
      exercise.muscle === "biceps" ||
      /\b(row|squat|curl|remo|sentadilla|desliz|towel|toalla)\b/.test(text))
  ) {
    return "Con toalla o mochila: usa una toalla en piso liso para deslizar o una mochila con libros como lastre.";
  }

  if (hasPullupBar && /\b(pull-?up|chin-?up|dominada|hanging|colgado)\b/.test(text)) {
    return "Con tu barra: verifica el ajuste en el marco y evita balancearte al iniciar cada repetición.";
  }

  if (hasBands && (exercise.equipment === "band" || /\b(band|banda)\b/.test(text))) {
    return "Con banda elástica: mantén tensión desde el inicio del recorrido y controla el regreso.";
  }

  return (
    FLOOR_ONLY_ALTERNATIVES[exercise.muscle] ??
    "En casa: ejecútalo libremente sobre el suelo controlando la respiración y el tempo."
  );
}
