import type { FitnessProfile, TemplateKey, WorkoutTemplate } from './types';
import { workoutTemplates } from './templates';

export function selectTemplate(
  profile: Pick<FitnessProfile, 'trainingDaysPerWeek'>,
): WorkoutTemplate {
  const key: TemplateKey =
    profile.trainingDaysPerWeek === 2
      ? 'full_body'
      : profile.trainingDaysPerWeek === 3
        ? 'alternating_full_body'
        : profile.trainingDaysPerWeek === 4
          ? 'upper_lower'
          : 'upper_lower_full_body';
  return workoutTemplates[key];
}

export function getTemplateDays(template: WorkoutTemplate, weekNumber = 1) {
  if (template.key !== 'alternating_full_body') return template.days;
  const startWithB = weekNumber % 2 === 0;
  const startIndex = startWithB ? 1 : 0;
  return Array.from({ length: 3 }, (_, index) => template.days[(startIndex + index) % 2]);
}
