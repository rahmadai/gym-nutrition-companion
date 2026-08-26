export type ExerciseType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'duration'
  | 'distance_duration'
  | 'assisted_bodyweight';

export type MovementPattern =
  | 'squat'
  | 'hip_hinge'
  | 'lunge'
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'shoulder_isolation'
  | 'biceps'
  | 'triceps'
  | 'calves'
  | 'core'
  | 'cardio'
  | 'mobility';

export type ExerciseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type ProgressionType = 'load' | 'reps' | 'duration' | 'distance' | 'assistance';

export type ExerciseAttribution = {
  creator: string;
  creatorUrl: string;
  license: string;
  licenseUrl: string;
  source?: {
    name: string;
    url: string;
    license: string;
    licenseUrl: string;
    changes: string;
  };
};

export type ExerciseFrame = {
  index: 1 | 2 | 3;
  assetPath: string;
  width: number;
  height: number;
  format: 'png';
  attribution: ExerciseAttribution;
};

/** Normalized data supplied by the pinned Workout Guide package. */
export type WorkoutGuideExercise = {
  exerciseId: string;
  slug: string;
  name: string;
  exerciseType: ExerciseType;
  equipment: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  isStretch: boolean;
  frames: [ExerciseFrame, ExerciseFrame, ExerciseFrame];
  attribution: ExerciseAttribution;
};

export type RepRange = { min: number; max: number };

/** Gym Companion-owned enrichment layered on top of Workout Guide metadata. */
export type ExerciseIntelligence = {
  movementPattern: MovementPattern;
  difficulty: ExerciseDifficulty;
  beginnerEligible: boolean;
  compound: boolean;
  unilateral: boolean;
  requiredEquipment: string[];
  defaultRepRange?: RepRange;
  defaultSets?: number;
  defaultRestSeconds?: number;
  progressionType: ProgressionType;
  alternatives: string[];
  coachingCues: string[];
};

export type GymCompanionExercise = WorkoutGuideExercise & ExerciseIntelligence;

export type ExerciseFilters = {
  query?: string;
  movementPattern?: MovementPattern;
  equipment?: string | readonly string[];
  beginnerEligible?: boolean;
  exerciseType?: ExerciseType | readonly ExerciseType[];
  muscleGroup?: string | readonly string[];
  curatedOnly?: boolean;
};

export type CuratedExerciseDefinition = ExerciseIntelligence & { exerciseId: string };
