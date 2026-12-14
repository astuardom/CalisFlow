import type {
  ActivityType,
  AlcoholType,
  EquipmentType,
  GoalType,
  InjuryType,
  LevelType,
  SleepType,
  SmokingType,
  TrainingStyle,
} from "../domain/types";

export const GOAL_OPTIONS: Array<{ id: GoalType; title: string; sub: string }> = [
  { id: "weight_loss", title: "Perder grasa y definirme", sub: "Sesiones dinámicas y mayor gasto calórico" },
  { id: "muscle", title: "Ganar fuerza y músculo", sub: "Más tensión mecánica y series de control" },
  { id: "toning", title: "Tonificar todo el cuerpo", sub: "Equilibrio entre fuerza y resistencia" },
  { id: "mobility", title: "Salud, postura y energía", sub: "Movilidad articular, espalda sana y core" },
];

export const LEVEL_OPTIONS: Array<{ id: LevelType; label: string; desc: string }> = [
  { id: "beginner", label: "Principiante", desc: "Empiezo o retomo desde cero" },
  { id: "intermediate", label: "Intermedio", desc: "Hago flexiones y sentadillas con control" },
  { id: "advanced", label: "Avanzado", desc: "Entreno calistenia con regularidad" },
];

export const TRAINING_STYLE_OPTIONS: Array<{
  id: TrainingStyle;
  label: string;
  badge?: string;
  desc: string;
}> = [
  {
    id: "hybrid",
    label: "Híbrido",
    badge: "Recomendado",
    desc: "Ejercicio principal en escalera (ladder) + resto en series clásicas",
  },
  {
    id: "ladder",
    label: "Escalera (Ladder)",
    desc: "Miniseries progresivas (2→3→4→5) con descansos cortos para máxima técnica",
  },
  {
    id: "classic",
    label: "Clásico",
    desc: "Series fijas tradicionales (ej. 3 × 10 reps) con descanso constante",
  },
];

export const ACTIVITY_OPTIONS: Array<{ id: ActivityType; label: string; sub: string }> = [
  { id: "sedentary", label: "Trabajo sentado / escritorio", sub: "Poca movilidad durante el día" },
  { id: "light", label: "Actividad ligera", sub: "Camino o me muevo ocasionalmente" },
  { id: "active", label: "Activo / de pie gran parte del día", sub: "Movimiento constante" },
  { id: "physical", label: "Trabajo físico intenso", sub: "Esfuerzo muscular diario" },
];

export const SLEEP_OPTIONS: Array<{ id: SleepType; label: string }> = [
  { id: "under_6", label: "Menos de 6 h" },
  { id: "6_7", label: "6 a 7 horas" },
  { id: "over_7", label: "7 a 9 horas" },
];

export const SMOKING_OPTIONS: Array<{ id: SmokingType; label: string }> = [
  { id: "no", label: "No fumo" },
  { id: "occasional", label: "Ocasional" },
  { id: "daily", label: "A diario" },
];

export const ALCOHOL_OPTIONS: Array<{ id: AlcoholType; label: string }> = [
  { id: "never", label: "Nunca / Casi nunca" },
  { id: "occasional", label: "Fines de semana" },
  { id: "frequent", label: "Frecuente" },
];

export const INJURY_OPTIONS: Array<{ id: InjuryType; label: string; sub: string }> = [
  { id: "none", label: "Ninguna molestia", sub: "Sin restricciones articulares" },
  { id: "wrists", label: "Muñecas sensibles", sub: "Adaptamos apoyos y flexiones" },
  { id: "shoulders", label: "Hombros delicados", sub: "Evitamos sobrecarga por encima de la cabeza" },
  { id: "lower_back", label: "Zona lumbar", sub: "Priorizamos estabilidad sin arqueo" },
  { id: "knees", label: "Rodillas", sub: "Eliminamos saltos e impacto alto" },
];

export const EQUIPMENT_OPTIONS: Array<{ id: EquipmentType; label: string; sub: string }> = [
  { id: "floor", label: "Suelo / colchoneta", sub: "Ejercicios libres sin objetos extra" },
  { id: "chair", label: "Silla firme o sofá", sub: "Fondos, búlgaras y flexiones inclinadas" },
  { id: "wall", label: "Pared despejada", sub: "Sentadilla isométrica y control vertical" },
  { id: "towel_backpack", label: "Toalla o mochila con peso", sub: "Deslizamientos en piso y lastre" },
  { id: "table", label: "Mesa sólida y estable", sub: "Remos invertidos para espalda" },
  { id: "pullup_bar", label: "Barra de dominadas", sub: "En marco de puerta o patio" },
  { id: "bands", label: "Bandas elásticas", sub: "Resistencia extra o asistencia" },
];

export const DAYS_PER_WEEK_OPTIONS = [3, 4, 5, 6] as const;
export const SESSION_MINUTES_OPTIONS = [15, 25, 35, 45] as const;
