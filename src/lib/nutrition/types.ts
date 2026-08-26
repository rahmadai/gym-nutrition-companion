import { z } from 'zod';

export const activityLevels = ['sedentary', 'light', 'moderate', 'very_active'] as const;
export const activityLevelSchema = z.enum(activityLevels);
export type ActivityLevel = z.infer<typeof activityLevelSchema>;
export const legacyActivityLevelSchema = z.enum([...activityLevels, 'high'] as const);
export type LegacyActivityLevel = z.infer<typeof legacyActivityLevelSchema>;
export function normalizeActivityLevel(value: LegacyActivityLevel): ActivityLevel {
  return value === 'high' ? 'very_active' : value;
}

export const nutritionProvenanceSchema = z
  .object({
    source: z.enum(['user', 'body_scan', 'calculated', 'ai_estimate']),
    sourceId: z.string().trim().min(1).optional(),
    algorithmVersion: z.string().trim().min(1).optional(),
    policyVersion: z.string().trim().min(1).optional(),
    calculatedAt: z.coerce.date().optional(),
  })
  .strict();
export type NutritionProvenance = z.infer<typeof nutritionProvenanceSchema>;
const kcal = z.number().int().finite().nonnegative().max(10000);
const grams = z.number().finite().nonnegative().max(2000);
export const nutritionProfileSchema = z
  .object({
    age: z.number().int().min(13).max(120),
    sex: z.enum(['female', 'male', 'intersex', 'prefer_not_to_say']),
    heightCm: z.number().finite().min(80).max(300),
    weightKg: z.number().finite().min(25).max(500),
    activityLevel: legacyActivityLevelSchema.transform(normalizeActivityLevel),
    goalType: z.enum(['lose_fat', 'build_muscle', 'recomposition', 'general_fitness']),
  })
  .strict();
export type NutritionProfile = z.infer<typeof nutritionProfileSchema>;
export const nutritionTargetSchema = z
  .object({
    bmrKcal: kcal.nullable(),
    tdeeKcal: kcal.nullable(),
    calorieTargetKcal: kcal.nullable(),
    proteinTargetG: grams.nullable(),
    carbsTargetG: grams.nullable(),
    fatTargetG: grams.nullable(),
    status: z.enum(['ready', 'review_required']),
    bmrSource: z.enum(['confirmed_body_scan', 'mifflin-st-jeor']).nullable(),
    provenance: nutritionProvenanceSchema,
  })
  .strict();
export type NutritionTarget = z.infer<typeof nutritionTargetSchema>;
export const foodItemSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    servingDescription: z.string().trim().max(240).default(''),
    caloriesKcal: kcal,
    proteinG: grams,
    carbsG: grams,
    fatG: grams,
    provenance: nutritionProvenanceSchema,
  })
  .strict();
export type FoodItem = z.infer<typeof foodItemSchema>;
export const mealSchema = z
  .object({
    eatenAt: z.coerce.date(),
    name: z.string().trim().min(1).max(160),
    imageStorageKey: z.string().trim().min(1).max(500).nullable().optional(),
    foodItems: z.array(foodItemSchema).max(100),
    provenance: nutritionProvenanceSchema,
  })
  .strict();
export type Meal = z.infer<typeof mealSchema>;
export const dailyNutritionSummarySchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    caloriesKcal: kcal,
    proteinG: grams,
    carbsG: grams,
    fatG: grams,
    mealCount: z.number().int().nonnegative(),
    target: nutritionTargetSchema.nullable(),
  })
  .strict();
export type DailyNutritionSummary = z.infer<typeof dailyNutritionSummarySchema>;

export type TrackingState = 'OPEN' | 'COMPLETE';
export type DailyReport = DailyNutritionSummary & { trackingState: TrackingState; estimatedTdeeKcal: number | null; energyBalanceKcal: number | null; targetGapKcal: number | null; timezone: string };
export type RollingNutritionSummary = { startDate: string; endDate: string; timezone: string; averageIntakeKcal: number | null; averageProteinG: number | null; averageCarbsG: number | null; averageFatG: number | null; averageEnergyBalanceKcal: number | null; completeDayCount: number; minimumCompleteDays: number; reliable: boolean; days: DailyReport[] };
