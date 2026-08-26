import { z } from 'zod';

export const profileSchema = z.object({
  age: z.number().int().min(13).max(120),
  sex: z.enum(['female', 'male', 'intersex', 'prefer_not_to_say']),
  heightCm: z.number().positive().max(300),
  currentWeightKg: z.number().positive().max(500),
  experienceLevel: z.enum(['new_to_gym', 'beginner', 'intermediate']),
});

export type ProfileInput = z.infer<typeof profileSchema>;
