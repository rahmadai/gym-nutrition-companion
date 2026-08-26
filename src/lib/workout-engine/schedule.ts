import type { WorkoutPlan } from './types';

export type CompletedWorkout = { workoutDayKey: string; completedAt: string };

export function getNextWorkoutDay(plan: WorkoutPlan, completed: readonly CompletedWorkout[] = []) {
  return plan.days[completed.length % plan.days.length];
}
