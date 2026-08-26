import {
  exercises as workoutGuideExercises,
  getAssetUrl as getWorkoutGuideAssetUrl,
  getExercise as getWorkoutGuideExercise,
  searchExercises,
  type Exercise as WorkoutGuideSourceExercise,
} from '@bryllim/workout-guide';

import { curatedExerciseDefinitions, curatedExerciseIds } from './curated-exercises';
import { equipmentMatches, normalizeEquipment } from './equipment';
import type {
  ExerciseAttribution,
  ExerciseFilters,
  ExerciseFrame,
  ExerciseIntelligence,
  GymCompanionExercise,
  WorkoutGuideExercise,
} from './types';

export const WORKOUT_GUIDE_VERSION = '1.0.0' as const;

function mapAttribution(
  attribution: WorkoutGuideSourceExercise['attribution'],
): ExerciseAttribution {
  return {
    creator: attribution.creator,
    creatorUrl: attribution.creatorUrl,
    license: attribution.license,
    licenseUrl: attribution.licenseUrl,
    source: attribution.source,
  };
}

function mapExercise(source: WorkoutGuideSourceExercise): WorkoutGuideExercise {
  const frames = source.frames.map((frame) => ({
    index: frame.index,
    assetPath: frame.path,
    width: frame.width,
    height: frame.height,
    format: frame.format,
    attribution: mapAttribution(frame.attribution),
  })) as [ExerciseFrame, ExerciseFrame, ExerciseFrame];

  return {
    exerciseId: source.id,
    slug: source.slug,
    name: source.name,
    exerciseType: source.exerciseType,
    equipment: source.equipment,
    primaryMuscle: source.primaryMuscle,
    secondaryMuscles: [...source.secondaryMuscles],
    isStretch: source.isStretch,
    frames,
    attribution: mapAttribution(source.attribution),
  };
}

function getDefinition(exerciseId: string): ExerciseIntelligence | null {
  const definition = curatedExerciseDefinitions.find((item) => item.exerciseId === exerciseId);
  if (!definition) return null;
  const { exerciseId: _id, ...intelligence } = definition;
  return intelligence;
}

function enrich(source: WorkoutGuideExercise): GymCompanionExercise | null {
  const intelligence = getDefinition(source.exerciseId);
  if (!intelligence) return null;
  return { ...source, ...intelligence };
}

export function getExercise(idOrSlug: string): GymCompanionExercise | WorkoutGuideExercise | null {
  const source = getWorkoutGuideExercise(idOrSlug);
  if (!source) return null;
  const normalized = mapExercise(source);
  return enrich(normalized) ?? normalized;
}

export function getCuratedExercises(): GymCompanionExercise[] {
  return curatedExerciseIds.map((id) => {
    const exercise = getExercise(id);
    if (!exercise || !('movementPattern' in exercise)) {
      throw new Error(
        `Curated exercise is missing from Workout Guide ${WORKOUT_GUIDE_VERSION}: ${id}`,
      );
    }
    return exercise;
  });
}

export function getExercisesByMovementPattern(pattern: GymCompanionExercise['movementPattern']) {
  return getCuratedExercises().filter((exercise) => exercise.movementPattern === pattern);
}

function matchesEquipment(
  exercise: WorkoutGuideExercise | GymCompanionExercise,
  filter: string | readonly string[],
) {
  const requested = Array.isArray(filter) ? filter : [filter];
  if ('requiredEquipment' in exercise) {
    return requested.some((item) => equipmentMatches(exercise.requiredEquipment, [item]));
  }
  const normalized = normalizeEquipment(exercise.equipment);
  return requested.some((item) => normalized === normalizeEquipment(item));
}

function matchesList(value: string, filter: string | readonly string[]) {
  const values = Array.isArray(filter) ? filter : [filter];
  return values.some((item) => item.toLowerCase() === value.toLowerCase());
}

export function findExercises(
  filters: ExerciseFilters = {},
): Array<GymCompanionExercise | WorkoutGuideExercise> {
  const source = filters.curatedOnly
    ? getCuratedExercises()
    : workoutGuideExercises.map(mapExercise).map((exercise) => enrich(exercise) ?? exercise);
  return source.filter((exercise) => {
    if (
      filters.query &&
      !searchExercises(filters.query).some((match) => match.id === exercise.exerciseId)
    )
      return false;
    if (
      filters.movementPattern &&
      (!('movementPattern' in exercise) || exercise.movementPattern !== filters.movementPattern)
    )
      return false;
    if (filters.equipment && !matchesEquipment(exercise, filters.equipment)) return false;
    if (
      filters.beginnerEligible !== undefined &&
      (!('beginnerEligible' in exercise) || exercise.beginnerEligible !== filters.beginnerEligible)
    )
      return false;
    if (filters.exerciseType && !matchesList(exercise.exerciseType, filters.exerciseType))
      return false;
    if (
      filters.muscleGroup &&
      !matchesList(exercise.primaryMuscle, filters.muscleGroup) &&
      !exercise.secondaryMuscles.some((muscle) => matchesList(muscle, filters.muscleGroup!))
    )
      return false;
    return true;
  });
}

export function getExerciseAssetUrl(idOrSlug: string, frameIndex: 1 | 2 | 3, baseUrl: string) {
  return getWorkoutGuideAssetUrl(idOrSlug, frameIndex, { baseUrl });
}

export function getExerciseFrameRoute(idOrSlug: string, frameIndex: 1 | 2 | 3) {
  const exercise = getWorkoutGuideExercise(idOrSlug);
  return exercise ? `/api/exercises/${encodeURIComponent(exercise.id)}/frames/${frameIndex}` : null;
}
