export { curatedExerciseDefinitions, curatedExerciseIds } from './curated-exercises';
export { getAttributionText, WORKOUT_GUIDE_ATTRIBUTION } from './attribution';
export { anyEquipmentMatches, equipmentMatches, normalizeEquipment } from './equipment';
export {
  findExercises,
  getCuratedExercises,
  getExercise,
  getExerciseAssetUrl,
  getExerciseFrameRoute,
  getExercisesByMovementPattern,
  WORKOUT_GUIDE_VERSION,
} from './workout-guide-adapter';
export type {
  CuratedExerciseDefinition,
  ExerciseAttribution,
  ExerciseDifficulty,
  ExerciseFilters,
  ExerciseFrame,
  ExerciseIntelligence,
  ExerciseType,
  GymCompanionExercise,
  MovementPattern,
  ProgressionType,
  RepRange,
  WorkoutGuideExercise,
} from './types';
