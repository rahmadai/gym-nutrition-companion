import { getCuratedExercises } from '../exercise-library';

import { filterExerciseCandidates, rankExercises } from './scoring';
import type { ExerciseHistoryById, ExerciseSelection, FitnessProfile, WorkoutSlot } from './types';

export function selectExercises(
  profile: FitnessProfile,
  slots: readonly WorkoutSlot[],
  history: ExerciseHistoryById = new Map(),
) {
  const catalog = getCuratedExercises();
  const selected: ExerciseSelection[] = [];
  for (const slot of slots) {
    const candidates = filterExerciseCandidates(
      profile,
      slot,
      catalog.filter(
        (exercise) => !selected.some((item) => item.exercise.exerciseId === exercise.exerciseId),
      ),
    );
    const [best] = rankExercises(profile, slot, candidates, history);
    if (!best) throw new Error(`No valid exercise available for ${slot.pattern}`);
    selected.push({ slot, exercise: best.exercise, score: best.score });
  }
  return selected;
}
