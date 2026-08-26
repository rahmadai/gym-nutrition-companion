import { describe, expect, it } from 'vitest';
import {
  calculateFoodTotals,
  parseFoodAnalysisResponse,
  scaleFoodAnalysisItem,
} from './food-analysis';
const item = {
  name: 'Rice',
  estimatedPortionGrams: 100,
  calories: 130,
  proteinGrams: 2.7,
  carbsGrams: 28,
  fatGrams: 0.3,
};
describe('food analysis', () => {
  it('strictly parses JSON and computes totals from items', () => {
    const analysis = parseFoodAnalysisResponse(
      JSON.stringify({ mealName: 'Lunch', items: [item] }),
    );
    expect(calculateFoodTotals(analysis.items)).toEqual({
      calories: 130,
      proteinGrams: 2.7,
      carbsGrams: 28,
      fatGrams: 0.3,
    });
  });
  it('rejects model totals/unknown fields', () => {
    expect(() =>
      parseFoodAnalysisResponse(JSON.stringify({ mealName: 'x', items: [item], totalCalories: 1 })),
    ).toThrow();
  });
  it('scales macros proportionally when grams change', () => {
    expect(scaleFoodAnalysisItem(item, 200).calories).toBe(260);
  });
});
