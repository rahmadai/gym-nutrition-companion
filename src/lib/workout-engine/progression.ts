import type { GymCompanionExercise } from '../exercise-library';

import type { ExerciseHistory, LoggedSet, Prescription, ProgressionRecommendation } from './types';

function lastSets(history: ExerciseHistory | undefined) {
  return history?.sets ?? [];
}

function completedTargetRange(sets: LoggedSet[], prescription: Prescription) {
  if (!prescription.repRange || sets.length < prescription.sets) return false;
  return sets.every((set) => 'reps' in set && set.reps >= prescription.repRange!.max);
}

function underperformedRepeatedly(history: readonly ExerciseHistory[]) {
  return (
    history.length >= 2 &&
    history.slice(-2).every((session) => {
      const reps = session.sets.flatMap((set) => ('reps' in set ? [set.reps] : []));
      return reps.length > 0 && Math.max(...reps) < 6;
    })
  );
}

export function recommendProgression(
  exercise: GymCompanionExercise,
  prescription: Prescription,
  history: readonly ExerciseHistory[] = [],
  incrementKg = 2.5,
): ProgressionRecommendation {
  const latest = history.at(-1);
  if (!latest) {
    return {
      kind: 'starting_guidance',
      message:
        'Choose a comfortable starting weight that lets you complete the target range with good form.',
    };
  }
  const sets = lastSets(latest);
  switch (exercise.exerciseType) {
    case 'weight_reps': {
      const load = sets.find(
        (set): set is Extract<LoggedSet, { exerciseType: 'weight_reps' }> => 'loadKg' in set,
      )?.loadKg;
      if (completedTargetRange(sets, prescription) && load != null) {
        return {
          kind: 'increase',
          message: 'Increase load next session.',
          nextLoadKg: load + incrementKg,
        };
      }
      if (underperformedRepeatedly(history) && load != null) {
        return {
          kind: 'reduce',
          message: 'Reduce load slightly next session and rebuild with good form.',
          nextLoadKg: Math.max(0, load - incrementKg),
        };
      }
      return { kind: 'keep', message: 'Keep the same load and try to add a rep or two.' };
    }
    case 'assisted_bodyweight': {
      const assistance = sets.find(
        (set): set is Extract<LoggedSet, { exerciseType: 'assisted_bodyweight' }> =>
          'assistanceKg' in set,
      )?.assistanceKg;
      if (completedTargetRange(sets, prescription) && assistance != null) {
        return {
          kind: 'less_assistance',
          message: 'Use a little less assistance next session.',
          nextAssistanceKg: Math.max(0, assistance - incrementKg),
        };
      }
      return {
        kind: 'keep',
        message: 'Keep the same assistance and build toward the top of the range.',
      };
    }
    case 'bodyweight_reps':
      return completedTargetRange(sets, prescription)
        ? { kind: 'more_reps', message: 'Add a rep or two next session.' }
        : { kind: 'keep', message: 'Keep the same variation and build steady reps.' };
    case 'duration': {
      const duration = sets.find(
        (set): set is Extract<LoggedSet, { exerciseType: 'duration' }> => 'durationSeconds' in set,
      )?.durationSeconds;
      const target = prescription.durationSecondsRange?.max;
      return duration != null && target != null && duration >= target
        ? {
            kind: 'increase',
            message: 'Add a little time next session.',
            targetDurationSeconds: duration + 10,
          }
        : { kind: 'keep', message: 'Keep the same duration and stay controlled.' };
    }
    case 'distance_duration': {
      const distance = sets.find(
        (set): set is Extract<LoggedSet, { exerciseType: 'distance_duration' }> =>
          'distanceMeters' in set,
      )?.distanceMeters;
      return distance != null
        ? {
            kind: 'increase',
            message: 'Add a small amount of distance next session.',
            targetDistanceMeters: distance + 100,
          }
        : { kind: 'keep', message: 'Keep the same distance and sustainable pace.' };
    }
  }
}
