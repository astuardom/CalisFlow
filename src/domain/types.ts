export type GoalType = "weight_loss" | "muscle" | "toning" | "mobility";
export type LevelType = "beginner" | "intermediate" | "advanced";
export type TrainingStyle = "hybrid" | "classic" | "ladder";
export type ExerciseScheme = "straight" | "ladder";
export type GenderType = "male" | "female";
export type ActivityType = "sedentary" | "light" | "active" | "physical";
export type SleepType = "under_6" | "6_7" | "over_7";
export type SmokingType = "no" | "occasional" | "daily";
export type AlcoholType = "never" | "occasional" | "frequent";
export type InjuryType = "none" | "wrists" | "shoulders" | "lower_back" | "knees";
export type EquipmentType =
  | "floor"
  | "chair"
  | "wall"
  | "towel_backpack"
  | "table"
  | "pullup_bar"
  | "dip_bars"
  | "bands";

export type AppView =
  | "landing"
  | "onboarding"
  | "analyzing"
  | "overview"
  | "dashboard"
  | "workout"
  | "library"
  | "progress"
  | "hydration"
  | "skills";

export type RpeFeedback = "easy" | "ideal" | "hard";
export type WorkoutPhaseBlock = "warmup" | "main" | "cooldown";

export type CatalogStatus = "loading" | "ready" | "error";
export type CatalogSource = "network" | "cache" | "fallback";

export interface UserProfile {
  displayName?: string;
  goal: GoalType;
  level: LevelType;
  gender: GenderType;
  age: number;
  height: number;
  weight: number;
  targetWeight: number;
  activity: ActivityType;
  sleep: SleepType;
  smoking: SmokingType;
  alcohol: AlcoholType;
  injuries: InjuryType[];
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: EquipmentType[];
  trainingStyle: TrainingStyle;
  autoFlow: boolean;
  voiceEnabled: boolean;
  includeWarmup: boolean;
  includeCooldown: boolean;
}

export interface BiometricsResult {
  bmi: number;
  bmiCategory: string;
  calories: number;
  recovery: number;
  recommendedRest: number;
}

export interface Exercise {
  id: string;
  name: string;
  slug: string;
  muscle: string;
  bodyPart: string;
  equipment: string;
  category?: string;
  gifUrl: string;
  file?: string;
  instructions: string[];
}

export interface PlannedExercise extends Exercise {
  scheme: ExerciseScheme;
  sets: number;
  repsLabel: string;
  targetReps?: number;
  ladderRungs?: number[];
  ladderRounds?: number;
  rungRestSeconds?: number;
  isTimeBased: boolean;
  durationSeconds?: number;
  restSeconds: number;
  injuryWarning: string | null;
  homePropTip: string;
}

export interface WorkoutStep {
  id: string;
  block: WorkoutPhaseBlock;
  exerciseIdx: number;
  exercise: PlannedExercise;
  stepInExercise: number;
  totalStepsInExercise: number;
  roundNumber: number;
  totalRounds: number;
  rungIndex?: number;
  targetReps?: number;
  targetLabel: string;
  workSeconds: number;
  restAfterSeconds: number;
  restKind: "none" | "rung" | "set" | "exercise";
  needsTransitionPrep: boolean;
}

export interface WorkoutDay {
  dayNumber: number;
  title: string;
  focus: string;
  duration: number;
  estimatedMinutes: number;
  exercises: PlannedExercise[];
}

export interface WeightEntry {
  date: string;
  weight: number;
}

export interface SessionHistoryItem {
  id: string;
  date: string;
  sessionKey: string;
  dayTitle: string;
  durationSeconds: number;
  totalBlocks: number;
  rpe?: RpeFeedback;
}

export interface WorkoutProgress {
  completedSessions: string[];
  sessionDates: string[];
  streak: number;
  bestStreak: number;
  intensityOffset: number;
  totalMinutesTrained: number;
  weightLog: WeightEntry[];
  history: SessionHistoryItem[];
  unlockedSkillIds: string[];
}

export interface HydrationSettings {
  dailyGoalMl: number;
  servingMl: number;
  startHour: number;
  endHour: number;
  notificationsEnabled: boolean;
  isCustomGoal?: boolean;
}

export interface HydrationSlot {
  id: string;
  index: number;
  minuteOfDay: number;
  timeLabel: string;
  amountMl: number;
  completed: boolean;
  status: "completed" | "due" | "upcoming";
}

export interface HydrationState {
  settings: HydrationSettings;
  completedSlotsByDate: Record<string, string[]>;
  extraMlByDate: Record<string, number>;
}

export interface PersistedStateV4 {
  schemaVersion: 4;
  updatedAt: string;
  onboardingCompleted: boolean;
  profile: UserProfile;
  progress: WorkoutProgress;
  swappedExercises: Record<string, string>;
  hydration: HydrationState;
}

export interface WorkoutSummary {
  historyId: string;
  dayTitle: string;
  week: number;
  dayNumber: number;
  totalExercises: number;
  totalSets: number;
  elapsedSeconds: number;
  streak: number;
  intensityOffset: number;
}
