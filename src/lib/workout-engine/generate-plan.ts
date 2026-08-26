import { selectTemplate, getTemplateDays } from './select-template';
import { normalizeFitnessProfile } from './canonical-profile';
import { prescribeWorkout } from './prescription';
import { selectExercises } from './select-exercises';
import type {
  CanonicalProfileInput,
  ExerciseHistoryById,
  FitnessProfile,
  WorkoutPlan,
} from './types';

export function generateWorkoutPlan(
  profile: FitnessProfile,
  options: { weekNumber?: number; history?: ExerciseHistoryById } = {},
): WorkoutPlan {
  const weekNumber = options.weekNumber ?? 1;
  const history = options.history ?? new Map();
  const template = selectTemplate(profile);
  const days = getTemplateDays(template, weekNumber);
  return {
    version: '1',
    templateKey: template.key,
    templateVersion: template.version,
    weekNumber,
    days: days.map((day, index) => ({
      key: day.key,
      name: day.name,
      sequence: index + 1,
      exercises: prescribeWorkout(selectExercises(profile, day.slots, history), profile),
    })),
    generatedFrom: {
      goal: profile.goal,
      trainingDaysPerWeek: profile.trainingDaysPerWeek,
      sessionDurationMinutes: profile.sessionDurationMinutes,
    },
  };
}

export function generateWorkoutPlanFromM1(
  input: CanonicalProfileInput,
  options: { weekNumber?: number; history?: ExerciseHistoryById } = {},
) {
  return generateWorkoutPlan(normalizeFitnessProfile(input), options);
}
