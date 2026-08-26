import { equipmentMatches } from '../exercise-library';
import type { GymCompanionExercise } from '../exercise-library';

import type { ExerciseHistoryById, FitnessProfile, WorkoutSlot } from './types';

function hasLimitation(exercise: GymCompanionExercise, limitations: readonly string[]) {
  const joined = limitations.join(' ');
  const pattern = exercise.movementPattern;
  if (/(knee|knees|leg)/.test(joined) && (pattern === 'squat' || pattern === 'lunge')) return true;
  if (/(back|spine|disk|disc)/.test(joined) && pattern === 'hip_hinge') return true;
  if (
    /(shoulder|rotator)/.test(joined) &&
    ['vertical_push', 'shoulder_isolation'].includes(pattern)
  )
    return true;
  if (/(wrist|hand)/.test(joined) && pattern === 'horizontal_push') return true;
  return false;
}

export function exerciseConflictsWithLimitations(
  exercise: GymCompanionExercise,
  limitations: readonly string[],
) {
  return hasLimitation(exercise, limitations);
}

export function filterExerciseCandidates(
  profile: FitnessProfile,
  slot: WorkoutSlot,
  exercises: readonly GymCompanionExercise[],
) {
  return exercises.filter((exercise) => {
    if (exercise.movementPattern !== slot.pattern) return false;
    if (profile.experience !== 'intermediate' && !exercise.beginnerEligible) return false;
    if (!equipmentMatches(profile.equipment, exercise.requiredEquipment)) return false;
    if (exerciseConflictsWithLimitations(exercise, profile.limitations)) return false;
    return true;
  });
}

function segmentalSignal(
  profile: FitnessProfile,
  pattern: GymCompanionExercise['movementPattern'],
) {
  const lean = profile.bodyComposition?.segmentalLean;
  if (!lean) return 0;
  const upper = [lean.leftArmKg, lean.rightArmKg].filter((value): value is number => value != null);
  const lower = [lean.leftLegKg, lean.rightLegKg].filter((value): value is number => value != null);
  if (!upper.length || !lower.length) return 0;
  const upperAverage = upper.reduce((sum, value) => sum + value, 0) / upper.length;
  const lowerAverage = lower.reduce((sum, value) => sum + value, 0) / lower.length;
  const upperPattern = [
    'horizontal_push',
    'vertical_push',
    'horizontal_pull',
    'vertical_pull',
    'shoulder_isolation',
    'biceps',
    'triceps',
  ].includes(pattern);
  return upperPattern && upperAverage < lowerAverage * 0.42 ? 2 : 0;
}

export function scoreExercise(
  profile: FitnessProfile,
  slot: WorkoutSlot,
  exercise: GymCompanionExercise,
  history: ExerciseHistoryById = new Map(),
) {
  let score = 0;
  if (exercise.beginnerEligible) score += profile.experience === 'intermediate' ? 18 : 40;
  if (exercise.compound && slot.priority === 1) score += 12;
  if (profile.goal === 'build_muscle' && exercise.compound) score += 5;
  if (profile.goal === 'general_fitness' && exercise.difficulty === 'beginner') score += 4;
  if (profile.sessionDurationMinutes === 30 && exercise.requiredEquipment.length <= 1) score += 4;
  if (history.has(exercise.exerciseId)) score += 10;
  score += segmentalSignal(profile, exercise.movementPattern);
  return score;
}

export function rankExercises(
  profile: FitnessProfile,
  slot: WorkoutSlot,
  candidates: readonly GymCompanionExercise[],
  history: ExerciseHistoryById = new Map(),
) {
  return [...candidates]
    .map((exercise) => ({ exercise, score: scoreExercise(profile, slot, exercise, history) }))
    .sort(
      (a, b) => b.score - a.score || a.exercise.exerciseId.localeCompare(b.exercise.exerciseId),
    );
}
