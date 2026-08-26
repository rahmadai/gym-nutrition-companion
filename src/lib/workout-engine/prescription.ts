import type { GymCompanionExercise } from '../exercise-library';

import { slotsForDuration } from './workout-slots';
import type { FitnessProfile, PlannedExercise, Prescription, ExerciseSelection } from './types';

export const EFFORT_GUIDANCE =
  'Stop when you feel you could still perform about 2 good repetitions.';

export function prescribeExercise(
  exercise: GymCompanionExercise,
  profile: Pick<FitnessProfile, 'sessionDurationMinutes'>,
): Prescription {
  const baseSets = exercise.defaultSets ?? (exercise.compound ? 3 : 2);
  const sets = profile.sessionDurationMinutes === 30 ? Math.min(baseSets, 2) : baseSets;
  const baseRange = exercise.defaultRepRange ?? { min: 8, max: 12 };
  const prescription: Prescription = {
    sets,
    restSeconds: exercise.defaultRestSeconds ?? (exercise.compound ? 120 : 75),
    effortGuidance: EFFORT_GUIDANCE,
  };
  if (exercise.exerciseType === 'duration') prescription.durationSecondsRange = baseRange;
  else if (exercise.exerciseType === 'distance_duration')
    prescription.distanceMetersRange = baseRange;
  else prescription.repRange = baseRange;
  return prescription;
}

export function prescribeWorkout(
  selections: readonly ExerciseSelection[],
  profile: Pick<FitnessProfile, 'sessionDurationMinutes'>,
): PlannedExercise[] {
  const allowedSlots = slotsForDuration(
    selections.map((selection) => selection.slot),
    profile.sessionDurationMinutes,
  );
  return selections
    .filter((selection) => allowedSlots.includes(selection.slot))
    .map((selection) => ({
      ...selection,
      prescription: prescribeExercise(selection.exercise, profile),
    }));
}
