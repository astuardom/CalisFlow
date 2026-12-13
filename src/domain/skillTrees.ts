export type SkillBranchId = "push" | "core" | "legs" | "pull";

export interface SkillNode {
  id: string;
  branchId: SkillBranchId;
  tier: number;
  title: string;
  target: string;
  xp: number;
  tip: string;
}

export interface SkillBranch {
  id: SkillBranchId;
  title: string;
  subtitle: string;
  nodes: SkillNode[];
}

export const SKILL_BRANCHES: SkillBranch[] = [
  {
    id: "push",
    title: "Empuje y Tren Superior",
    subtitle: "De flexiones inclinadas al control vertical de hombros",
    nodes: [
      {
        id: "push-1",
        branchId: "push",
        tier: 1,
        title: "Flexiones inclinadas en silla",
        target: "12 reps limpias",
        xp: 50,
        tip: "Apoya la silla contra la pared y mantén cadera y abdomen en línea recta.",
      },
      {
        id: "push-2",
        branchId: "push",
        tier: 2,
        title: "Flexiones clásicas en suelo",
        target: "10 reps estrictas",
        xp: 100,
        tip: "Baja en 2 segundos con codos a 45° sin dejar caer la zona lumbar.",
      },
      {
        id: "push-3",
        branchId: "push",
        tier: 3,
        title: "Resistencia en flexiones",
        target: "20 reps seguidas",
        xp: 150,
        tip: "Usa el modo Escalera (Ladder) 2→3→4→5 para acumular volumen limpio.",
      },
      {
        id: "push-4",
        branchId: "push",
        tier: 4,
        title: "Flexiones diamante",
        target: "10 reps controladas",
        xp: 200,
        tip: "Mantén codos cerca del torso para proteger hombros y enfocar tríceps.",
      },
      {
        id: "push-5",
        branchId: "push",
        tier: 5,
        title: "Flexiones en pica (Hombros)",
        target: "10 reps profundas",
        xp: 250,
        tip: "Forma una V invertida firme y lleva la coronilla por delante de tus manos.",
      },
    ],
  },
  {
    id: "core",
    title: "Core de Acero",
    subtitle: "Estabilidad lumbar, control pélvico e isometría sólida",
    nodes: [
      {
        id: "core-1",
        branchId: "core",
        tier: 1,
        title: "Dead Bug sin despegar lumbar",
        target: "12 reps alternas",
        xp: 50,
        tip: "Exhala al extender pierna y brazo presionando suavemente el lumbar al piso.",
      },
      {
        id: "core-2",
        branchId: "core",
        tier: 2,
        title: "Plancha de antebrazos base",
        target: "30 seg sin temblar",
        xp: 100,
        tip: "Aprieta glúteos y empuja el suelo con los antebrazos separando escápulas.",
      },
      {
        id: "core-3",
        branchId: "core",
        tier: 3,
        title: "Plancha de acero",
        target: "60 seg continuos",
        xp: 150,
        tip: "Respira rítmicamente por nariz y boca sin aguantar el aire.",
      },
      {
        id: "core-4",
        branchId: "core",
        tier: 4,
        title: "Hollow Body Hold",
        target: "30 seg controlados",
        xp: 200,
        tip: "Empieza con rodillas recogidas si notas que se arquea la espalda baja.",
      },
      {
        id: "core-5",
        branchId: "core",
        tier: 5,
        title: "Hollow Hold completo",
        target: "60 seg en línea",
        xp: 250,
        tip: "Brazos atrás, piernas extendidas y tensión constante desde costillas a pelvis.",
      },
    ],
  },
  {
    id: "legs",
    title: "Piernas Sólidas en Casa",
    subtitle: "Fuerza unilateral, estabilidad de rodilla y potencia",
    nodes: [
      {
        id: "legs-1",
        branchId: "legs",
        tier: 1,
        title: "Sentadilla libre profunda",
        target: "15 reps controladas",
        xp: 50,
        tip: "Talones siempre apoyados y rodillas siguiendo la dirección de las puntas.",
      },
      {
        id: "legs-2",
        branchId: "legs",
        tier: 2,
        title: "Zancadas atrás alternas",
        target: "12 reps por pierna",
        xp: 100,
        tip: "Da un paso largo hacia atrás para reducir presión sobre la rodilla delantera.",
      },
      {
        id: "legs-3",
        branchId: "legs",
        tier: 3,
        title: "Wall-Sit en pared",
        target: "45 seg a 90°",
        xp: 150,
        tip: "Espalda plana contra la pared y manos fuera de los muslos.",
      },
      {
        id: "legs-4",
        branchId: "legs",
        tier: 4,
        title: "Puente de glúteo a una pierna",
        target: "12 reps por lado",
        xp: 200,
        tip: "Sostén 1 segundo arriba manteniendo ambas caderas niveladas.",
      },
      {
        id: "legs-5",
        branchId: "legs",
        tier: 5,
        title: "Sentadilla búlgara en silla",
        target: "10 reps por pierna",
        xp: 250,
        tip: "Desciende verticalmente con bajada lenta de 3 segundos y torso estable.",
      },
    ],
  },
  {
    id: "pull",
    title: "Espalda y Postura",
    subtitle: "Retracción escapular, tracción horizontal y barra",
    nodes: [
      {
        id: "pull-1",
        branchId: "pull",
        tier: 1,
        title: "Ángeles escapulares en suelo",
        target: "15 reps lentas",
        xp: 50,
        tip: "Mantén la mirada hacia el suelo y junta escápulas atrás en cada recorrido.",
      },
      {
        id: "pull-2",
        branchId: "pull",
        tier: 2,
        title: "Tracción Superman controlada",
        target: "15 reps con pausa",
        xp: 100,
        tip: "Lleva los codos hacia las costillas apretando dorsales 1 segundo.",
      },
      {
        id: "pull-3",
        branchId: "pull",
        tier: 3,
        title: "Remo invertido bajo mesa/barra",
        target: "10 reps al pecho",
        xp: 150,
        tip: "Verifica siempre estabilidad de la mesa y mantén cuerpo rígido como tabla.",
      },
      {
        id: "pull-4",
        branchId: "pull",
        tier: 4,
        title: "Remo invertido piernas rectas",
        target: "15 reps estrictas",
        xp: 200,
        tip: "Extiende por completo los brazos abajo sin perder activación de hombros.",
      },
      {
        id: "pull-5",
        branchId: "pull",
        tier: 5,
        title: "Dominadas estrictas en barra",
        target: "5 reps limpias",
        xp: 250,
        tip: "Inicia deprimiendo escápulas y sube la barbilla por encima de la barra sin impulso.",
      },
    ],
  },
];

export const ALL_SKILL_NODE_IDS = new Set(
  SKILL_BRANCHES.flatMap((branch) => branch.nodes.map((node) => node.id))
);

export interface SkillProgressSummary {
  unlockedCount: number;
  totalCount: number;
  totalXp: number;
  maxXp: number;
  percent: number;
  rankTitle: string;
  nextRecommendedNodes: SkillNode[];
}

export function getCalisthenicsRank(xp: number): string {
  if (xp >= 2400) return "Maestro Calisténico";
  if (xp >= 1500) return "Atleta Avanzado";
  if (xp >= 800) return "Control Corporal";
  if (xp >= 300) return "Base Sólida";
  return "Iniciado en Casa";
}

export function getSkillProgressSummary(unlockedIds: string[]): SkillProgressSummary {
  const unlockedSet = new Set(unlockedIds);
  const allNodes = SKILL_BRANCHES.flatMap((b) => b.nodes);
  const unlockedNodes = allNodes.filter((n) => unlockedSet.has(n.id));
  const totalXp = unlockedNodes.reduce((sum, n) => sum + n.xp, 0);
  const maxXp = allNodes.reduce((sum, n) => sum + n.xp, 0);

  const nextRecommendedNodes: SkillNode[] = [];
  for (const branch of SKILL_BRANCHES) {
    const nextInBranch = branch.nodes.find((n) => !unlockedSet.has(n.id));
    if (nextInBranch) {
      nextRecommendedNodes.push(nextInBranch);
    }
  }

  return {
    unlockedCount: unlockedNodes.length,
    totalCount: allNodes.length,
    totalXp,
    maxXp,
    percent: Math.round((unlockedNodes.length / Math.max(1, allNodes.length)) * 100),
    rankTitle: getCalisthenicsRank(totalXp),
    nextRecommendedNodes,
  };
}

export function toggleSkillNode(unlockedIds: string[], nodeId: string): string[] {
  if (!ALL_SKILL_NODE_IDS.has(nodeId)) return unlockedIds;
  return unlockedIds.includes(nodeId)
    ? unlockedIds.filter((id) => id !== nodeId)
    : [...unlockedIds, nodeId];
}
