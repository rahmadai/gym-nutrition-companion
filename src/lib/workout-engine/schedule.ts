import type { WorkoutPlan } from './types';
import { getTemplateDays } from './select-template';
import { workoutTemplates } from './templates';

export type CompletedWorkout = { workoutDayKey: string; completedAt: string };

export function getNextWorkoutDay(plan: WorkoutPlan, completed: readonly CompletedWorkout[] = []) {
  const completedCount = completed.length;

  // A three-day full-body plan alternates its starting day each week. The
  // persisted plan contains the first week's A/B/A rows, so resolve the
  // corresponding A/B row for later weeks without regenerating the plan or
  // invalidating historical sessions.
  if (plan.templateKey === 'alternating_full_body') {
    const template = workoutTemplates.alternating_full_body;
    const weekNumber = Math.floor(completedCount / 3) + 1;
    const cyclePosition = completedCount % 3;
    const weeklyDay = getTemplateDays(template, weekNumber)[cyclePosition];
    if (weekNumber === 1) return plan.days[cyclePosition];
    const persistedDay = plan.days.find((day) => day.key === weeklyDay.key);
    if (persistedDay) return persistedDay;
  }

  return plan.days[completedCount % plan.days.length];
}
