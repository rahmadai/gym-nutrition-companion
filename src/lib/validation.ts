import { z } from 'zod';

export const profileSchema = z.object({
  age: z.number().int().min(13).max(120),
  sex: z.enum(['female', 'male', 'intersex', 'prefer_not_to_say']),
  heightCm: z.number().min(80).max(300),
  currentWeightKg: z.number().min(25).max(500),
  experienceLevel: z.enum(['new_to_gym', 'beginner', 'intermediate']),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export const goalTypeSchema = z.enum([
  'lose_fat',
  'build_muscle',
  'recomposition',
  'general_fitness',
]);
export type GoalType = z.infer<typeof goalTypeSchema>;

export const trainingPreferencesSchema = z.object({
  trainingDaysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  sessionDurationMinutes: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(75)]),
  activityLevel: z
    .enum(['sedentary', 'light', 'moderate', 'very_active', 'high'])
    .transform((value) => (value === 'high' ? 'very_active' : value))
    .default('moderate'),
  equipmentContext: z.string().trim().max(500).default('Standard gym'),
  limitationsText: z.string().trim().max(1000).default(''),
});

export const goalInputSchema = z.object({ goalType: goalTypeSchema });

export const onboardingStepSchema = z.enum(['profile', 'body_scan', 'goal', 'training', 'ready']);
