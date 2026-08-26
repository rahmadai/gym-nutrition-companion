import { z } from 'zod';

const nonNegative = z.number().finite().nonnegative().max(10000);
export const foodAnalysisItemSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    estimatedPortionGrams: z.number().finite().positive().max(2000).optional(),
    calories: nonNegative,
    proteinGrams: nonNegative,
    carbsGrams: nonNegative,
    fatGrams: nonNegative,
    confidence: z.number().finite().min(0).max(1).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();
export const foodAnalysisSchema = z
  .object({
    mealName: z.string().trim().min(1).max(160),
    items: z.array(foodAnalysisItemSchema).min(1).max(100),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict();
export type FoodAnalysis = z.infer<typeof foodAnalysisSchema>;
export type FoodAnalysisItem = z.infer<typeof foodAnalysisItemSchema>;
export function calculateFoodTotals(items: FoodAnalysisItem[]) {
  return items.reduce(
    (t, i) => ({
      calories: t.calories + i.calories,
      proteinGrams: t.proteinGrams + i.proteinGrams,
      carbsGrams: t.carbsGrams + i.carbsGrams,
      fatGrams: t.fatGrams + i.fatGrams,
    }),
    { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 },
  );
}
export function scaleFoodAnalysisItem(item: FoodAnalysisItem, grams: number): FoodAnalysisItem {
  if (!item.estimatedPortionGrams || grams <= 0) return { ...item, estimatedPortionGrams: grams };
  const factor = grams / item.estimatedPortionGrams;
  return {
    ...item,
    estimatedPortionGrams: grams,
    calories: item.calories * factor,
    proteinGrams: item.proteinGrams * factor,
    carbsGrams: item.carbsGrams * factor,
    fatGrams: item.fatGrams * factor,
  };
}
