import { API_BASE } from "../data/constants";
import type { Exercise, InjuryType, PlannedExercise } from "./types";

interface MobilityBlockDef {
  id: string;
  name: string;
  muscle: string;
  durationSeconds: number;
  file: string;
  tip: string;
  instructions: string[];
  focus?: "upper" | "lower" | "all";
  priorityForInjury?: InjuryType;
}

const WARMUP_LIBRARY: MobilityBlockDef[] = [
  {
    id: "warmup-wrists",
    name: "Círculos y movilidad de muñecas",
    muscle: "forearms",
    durationSeconds: 35,
    file: "forearms/wrist-circles.gif",
    tip: "Círculos suaves y apoyo controlado de palmas para lubricar muñecas antes de empujar.",
    instructions: [
      "Entrelaza los dedos y dibuja círculos lentos con ambas muñecas durante 15 segundos.",
      "Apoya las palmas en el suelo en cuatro apoyos con dedos abiertos y balancea suavemente hacia adelante y atrás.",
      "Invierte el dorso de las manos suavemente sobre el suelo sin dolor para liberar tensión.",
    ],
    focus: "upper",
    priorityForInjury: "wrists",
  },
  {
    id: "warmup-shoulders",
    name: "Apertura dinámica de pecho y hombros",
    muscle: "delts",
    durationSeconds: 40,
    file: "pectorals/dynamic-chest-stretch-male.gif",
    tip: "Activa escápulas y hombros manteniendo el cuello relajado.",
    instructions: [
      "Realiza aperturas amplias de brazos abriendo el pecho con el cuello relajado.",
      "Alterna brazos cruzando frente al torso con ritmo fluido y controlado.",
      "Aprieta suavemente las escápulas al abrir manteniendo respiración constante.",
    ],
    focus: "upper",
    priorityForInjury: "shoulders",
  },
  {
    id: "warmup-cat-cow",
    name: "Movilidad lumbar y basculación pélvica",
    muscle: "spine",
    durationSeconds: 45,
    file: "abs/pelvic-tilt.gif",
    tip: "Moviliza pelvis y espalda baja suavemente coordinando inhalación y exhalación.",
    instructions: [
      "Acuéstate boca arriba con rodillas flexionadas y pies firmes en el suelo.",
      "Exhala presionando suavemente la zona lumbar contra la colchoneta.",
      "Inhala relajando la pelvis a posición neutra sin forzar el arqueo.",
    ],
    focus: "all",
    priorityForInjury: "lower_back",
  },
  {
    id: "warmup-hips-knees",
    name: "Círculos de rodillas y movilidad de cadera",
    muscle: "glutes",
    durationSeconds: 45,
    file: "calves/circles-knee-stretch.gif",
    tip: "Prepara rodillas, tobillos y caderas con rango controlado sin impactos.",
    instructions: [
      "Coloca las manos ligeramente por encima de las rodillas con pies juntos.",
      "Dibuja círculos lentos y controlados hacia un lado durante 20 segundos.",
      "Cambia el sentido manteniendo la planta de los pies estable en el suelo.",
    ],
    focus: "lower",
    priorityForInjury: "knees",
  },
  {
    id: "warmup-march",
    name: "Paso activo de activación cardiovascular",
    muscle: "cardio",
    durationSeconds: 45,
    file: "cardio/back-and-forth-step.gif",
    tip: "Eleva suavemente el pulso y la temperatura corporal sin saltos bruscos.",
    instructions: [
      "Da pasos rítmicos adelante y atrás acompañando con el movimiento natural de brazos.",
      "Mantén pisada suave y abdomen ligeramente activo.",
      "Aumenta progresivamente el ritmo en los últimos 15 segundos.",
    ],
    focus: "all",
  },
];

const COOLDOWN_LIBRARY: MobilityBlockDef[] = [
  {
    id: "cooldown-child-pose",
    name: "Estiramiento lumbar sentado y respiración",
    muscle: "spine",
    durationSeconds: 45,
    file: "lats/seated-lower-back-stretch.gif",
    tip: "Relaja espalda baja, dorsales y hombros con exhalaciones lentas de 4 segundos.",
    instructions: [
      "Siéntate con piernas cómodas y flexiona suavemente el torso hacia adelante.",
      "Deja caer cabeza y hombros sin forzar ni hacer rebotes.",
      "Inhala profundo por la nariz y exhala largo liberando tensión lumbar.",
    ],
    focus: "all",
  },
  {
    id: "cooldown-chest-opener",
    name: "Estiramiento de pecho y hombro frontal",
    muscle: "pectorals",
    durationSeconds: 35,
    file: "pectorals/chest-and-front-of-shoulder-stretch.gif",
    tip: "Abre el tórax con suavidad para compensar las series de empuje.",
    instructions: [
      "Abre el pecho llevando suavemente el brazo hacia atrás sin encoger el hombro.",
      "Mantén la zona lumbar neutra y la mirada al frente.",
      "Sostén respirando con calma y cambia de lado a mitad del tiempo.",
    ],
    focus: "upper",
  },
  {
    id: "cooldown-hamstrings-hips",
    name: "Estiramiento de glúteos y cadera sentado",
    muscle: "glutes",
    durationSeconds: 45,
    file: "glutes/seated-glute-stretch.gif",
    tip: "Descarga glúteos y piriforme tras el trabajo de piernas manteniendo espalda larga.",
    instructions: [
      "Siéntate estable y cruza un tobillo sobre el muslo contrario.",
      "Inclina suavemente el pecho hacia adelante hasta sentir un estiramiento cómodo.",
      "Cambia de pierna a mitad del temporizador.",
    ],
    focus: "lower",
  },
];

function toPlannedMobility(def: MobilityBlockDef): PlannedExercise {
  return {
    id: def.id,
    name: def.name,
    slug: def.id,
    muscle: def.muscle,
    bodyPart: def.muscle,
    equipment: "bodyweight",
    category: "mobility",
    file: def.file,
    gifUrl: `${API_BASE}/${def.file}`,
    instructions: def.instructions,
    scheme: "straight",
    sets: 1,
    isTimeBased: true,
    durationSeconds: def.durationSeconds,
    repsLabel: `${def.durationSeconds} seg`,
    restSeconds: 10,
    injuryWarning: null,
    homePropTip: def.tip,
  };
}

function detectDayFocus(mainExercises: Exercise[]): "upper" | "lower" {
  const lowerMuscles = new Set(["quads", "glutes", "hamstrings", "calves"]);
  const lowerCount = mainExercises.filter((ex) => lowerMuscles.has(ex.muscle)).length;
  return lowerCount >= Math.ceil(mainExercises.length / 2) ? "lower" : "upper";
}

export function buildWarmupExercises(
  mainExercises: Exercise[],
  injuries: InjuryType[]
): PlannedExercise[] {
  const focus = detectDayFocus(mainExercises);
  const selected: MobilityBlockDef[] = [];

  for (const block of WARMUP_LIBRARY) {
    if (block.priorityForInjury && injuries.includes(block.priorityForInjury)) {
      selected.push(block);
    }
  }

  for (const block of WARMUP_LIBRARY) {
    if (selected.length >= 3) break;
    if (selected.some((item) => item.id === block.id)) continue;
    if (block.focus === focus || block.focus === "all") {
      selected.push(block);
    }
  }

  return selected.slice(0, 3).map(toPlannedMobility);
}

export function buildCooldownExercises(mainExercises: Exercise[]): PlannedExercise[] {
  const focus = detectDayFocus(mainExercises);
  const matching = COOLDOWN_LIBRARY.filter(
    (block) => block.focus === "all" || block.focus === focus
  );
  return matching.slice(0, 2).map(toPlannedMobility);
}
