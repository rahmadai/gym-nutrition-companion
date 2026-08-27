import { describe, expect, it } from 'vitest';
import {
  analyzeFoodImage,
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

  it('retries a transient provider failure once before returning an error', async () => {
    const originalKey = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = 'test-key';
    let attempts = 0;
    try {
      const result = await analyzeFoodImage(
        { data: 'base64-image', mimeType: 'image/jpeg' },
        {
          provider: {
            analyzeImage: async () => {
              attempts += 1;
              if (attempts === 1) throw new Error('temporary provider failure');
              return JSON.stringify({ mealName: 'Lunch', items: [item] });
            },
          },
          retryDelayMs: 0,
        },
      );
      expect(result.mealName).toBe('Lunch');
      expect(attempts).toBe(2);
    } finally {
      if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = originalKey;
    }
  });

  it('retries invalid model output once', async () => {
    const originalKey = process.env.OPENROUTER_API_KEY;
    process.env.OPENROUTER_API_KEY = 'test-key';
    let attempts = 0;
    try {
      await analyzeFoodImage(
        { data: 'base64-image', mimeType: 'image/jpeg' },
        {
          provider: {
            analyzeImage: async () => {
              attempts += 1;
              return attempts === 1
                ? JSON.stringify({ mealName: 'Lunch', items: [] })
                : JSON.stringify({ mealName: 'Lunch', items: [item] });
            },
          },
          retryDelayMs: 0,
        },
      );
      expect(attempts).toBe(2);
    } finally {
      if (originalKey === undefined) delete process.env.OPENROUTER_API_KEY;
      else process.env.OPENROUTER_API_KEY = originalKey;
    }
  });
});
