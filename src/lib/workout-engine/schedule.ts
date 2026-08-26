import type { WorkoutPlan } from './types';

export type CompletedWorkout = { workoutDayKey: string; completedAt: string };

export function getNextWorkoutDay(plan: WorkoutPlan, completed: readonly CompletedWorkout[] = []) {
  const completedKeys = new Set(completed.map((session) => session.workoutDayKey));
  const nextUnfinished = plan.days.find((day) => !completedKeys.has(day.key));
  return nextUnfinished ?? plan.days[completed.length % plan.days.length];
}
