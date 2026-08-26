import type {
  ExerciseType,
  GymCompanionExercise,
  MovementPattern,
  RepRange,
} from '../exercise-library';

export type TrainingExperience = 'new' | 'beginner' | 'intermediate';
export type WorkoutGoal = 'lose_fat' | 'build_muscle' | 'recomposition' | 'general_fitness';
export type TrainingEnvironment = 'commercial_gym' | 'home_gym' | 'limited_equipment';
export type TrainingDaysPerWeek = 2 | 3 | 4 | 5;
export type SessionDurationMinutes = 30 | 45 | 60 | 75;

export type SegmentalLean = {
  leftArmKg?: number;
  rightArmKg?: number;
  trunkKg?: number;
  leftLegKg?: number;
  rightLegKg?: number;
};

export type BodyComposition = {
  bodyFatPercentage?: number;
  skeletalMuscleMassKg?: number;
  bodyFatMassKg?: number;
  bmrKcal?: number;
  segmentalLean?: SegmentalLean;
};

export type FitnessProfile = {
  age: number;
  sex: 'male' | 'female' | 'unspecified';
  heightCm: number;
  weightKg: number;
  experience: TrainingExperience;
  goal: WorkoutGoal;
  trainingDaysPerWeek: TrainingDaysPerWeek;
  sessionDurationMinutes: SessionDurationMinutes;
  environment: TrainingEnvironment;
  equipment: string[];
  limitations: string[];
  bodyComposition?: BodyComposition;
};

export type CanonicalProfileInput = {
  profile: {
    age: number | null;
    sex: string | null;
    heightCm: number | null;
    currentWeightKg: number | null;
    experienceLevel: string | null;
    activityLevel?: string | null;
    equipmentContext?: string | null;
    limitationsText?: string | null;
  };
  goal: {
    goalType: string;
    trainingDaysPerWeek: number;
    sessionDurationMinutes: number;
  };
  bodyComposition?: {
    core?: {
      bodyFatPercentage?: number | null;
      skeletalMuscleMassKg?: number | null;
      bodyFatMassKg?: number | null;
      weightKg?: number | null;
    };
    contextual?: { bmrKcal?: number | null };
    segmentalLean?: {
      leftArmKg?: number | null;
      rightArmKg?: number | null;
      trunkKg?: number | null;
      leftLegKg?: number | null;
      rightLegKg?: number | null;
    } | null;
  };
};

export type TemplateKey =
  | 'full_body'
  | 'alternating_full_body'
  | 'upper_lower'
  | 'upper_lower_full_body';

export type WorkoutSlot = {
  pattern: MovementPattern;
  priority: 1 | 2 | 3;
  label?: string;
};

export type WorkoutTemplateDay = {
  key: string;
  name: string;
  slots: WorkoutSlot[];
};

export type WorkoutTemplate = {
  key: TemplateKey;
  version: '1';
  name: string;
  days: WorkoutTemplateDay[];
};

export type ExerciseSelection = {
  slot: WorkoutSlot;
  exercise: GymCompanionExercise;
  score: number;
};

export type Prescription = {
  sets: number;
  restSeconds: number;
  repRange?: RepRange;
  durationSecondsRange?: RepRange;
  distanceMetersRange?: RepRange;
  effortGuidance: string;
};

export type PlannedExercise = ExerciseSelection & { prescription: Prescription };

export type PlannedWorkoutDay = {
  key: string;
  name: string;
  sequence: number;
  exercises: PlannedExercise[];
};

export type WorkoutPlan = {
  version: '1';
  templateKey: TemplateKey;
  templateVersion: '1';
  weekNumber: number;
  days: PlannedWorkoutDay[];
  generatedFrom: {
    goal: WorkoutGoal;
    trainingDaysPerWeek: TrainingDaysPerWeek;
    sessionDurationMinutes: SessionDurationMinutes;
  };
};

export type LoggedSet =
  | { exerciseType: 'weight_reps'; loadKg: number; reps: number }
  | { exerciseType: 'bodyweight_reps'; reps: number; externalLoadKg?: number }
  | { exerciseType: 'duration'; durationSeconds: number }
  | { exerciseType: 'distance_duration'; distanceMeters: number; durationSeconds: number }
  | { exerciseType: 'assisted_bodyweight'; assistanceKg: number; reps: number };

export type ExerciseHistory = {
  exerciseId: string;
  completedAt: string;
  sets: LoggedSet[];
};

export type ProgressionRecommendation = {
  kind: 'starting_guidance' | 'keep' | 'increase' | 'reduce' | 'more_reps' | 'less_assistance';
  message: string;
  nextLoadKg?: number;
  nextAssistanceKg?: number;
  targetReps?: number;
  targetDurationSeconds?: number;
  targetDistanceMeters?: number;
};

export type ExerciseHistoryById = ReadonlyMap<string, ExerciseHistory[]>;

export type ExerciseTypeForLog = ExerciseType;
