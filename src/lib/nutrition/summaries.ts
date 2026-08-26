import type { DailyNutritionSummary, FoodItem, NutritionTarget } from './types';

/** Pure aggregation used by daily tracking; it never mutates or re-estimates food. */
export function summarizeMeals(
  date: string,
  meals: readonly (readonly FoodItem[])[],
  target: NutritionTarget | null = null,
): DailyNutritionSummary {
  const totals = meals.flat().reduce(
    (sum, item) => ({
      caloriesKcal: sum.caloriesKcal + item.caloriesKcal,
      proteinG: sum.proteinG + item.proteinG,
      carbsG: sum.carbsG + item.carbsG,
      fatG: sum.fatG + item.fatG,
    }),
    { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
  return { date, ...totals, mealCount: meals.length, target };
}
