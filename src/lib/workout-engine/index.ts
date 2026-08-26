export { normalizeFitnessProfile } from './canonical-profile';
export { generateWorkoutPlan, generateWorkoutPlanFromM1 } from './generate-plan';
export { prescribeExercise, prescribeWorkout, EFFORT_GUIDANCE } from './prescription';
export { recommendProgression } from './progression';
export { getNextWorkoutDay } from './schedule';
export {
  filterExerciseCandidates,
  exerciseConflictsWithLimitations,
  rankExercises,
  scoreExercise,
} from './scoring';
export { selectExercises } from './select-exercises';
export { getTemplateDays, selectTemplate } from './select-template';
export { workoutTemplates } from './templates';
export { requiredPatterns, slotsForDuration } from './workout-slots';
export type { CompletedWorkout } from './schedule';
export type {
  BodyComposition,
  CanonicalProfileInput,
  ExerciseHistory,
  ExerciseHistoryById,
  ExerciseSelection,
  FitnessProfile,
  LoggedSet,
  PlannedExercise,
  PlannedWorkoutDay,
  Prescription,
  ProgressionRecommendation,
  SegmentalLean,
  TemplateKey,
  TrainingDaysPerWeek,
  WorkoutGoal,
  WorkoutPlan,
  WorkoutSlot,
  WorkoutTemplate,
  WorkoutTemplateDay,
} from './types';
