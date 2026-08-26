import type { FitnessProfile, WorkoutSlot } from './types';

export function slotsForDuration(
  slots: readonly WorkoutSlot[],
  duration: FitnessProfile['sessionDurationMinutes'],
) {
  const maximumPriority = duration === 30 ? 1 : duration === 45 ? 2 : 3;
  return slots.filter((slot) => slot.priority <= maximumPriority);
}

export function requiredPatterns(slots: readonly WorkoutSlot[]) {
  return [...new Set(slots.filter((slot) => slot.priority === 1).map((slot) => slot.pattern))];
}
