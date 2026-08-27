import { describe, expect, it } from 'vitest';

import { readFoodResponse } from '../lib/food-upload';

describe('MealCapture food responses', () => {
  it('reads successful upload and analysis responses exactly once', async () => {
    const responses = [
      new Response(JSON.stringify({ analysis: { id: 'analysis-id' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
      new Response(JSON.stringify({ analysis: { mealName: 'Lunch', items: [] } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    ];
    let reads = 0;
    for (const response of responses) {
      const json = response.json.bind(response);
      response.json = async () => {
        reads += 1;
        return json();
      };
    }

    await expect(readFoodResponse(responses[0])).resolves.toEqual({
      analysis: { id: 'analysis-id' },
    });
    await expect(readFoodResponse(responses[1])).resolves.toEqual({
      analysis: { mealName: 'Lunch', items: [] },
    });
    expect(reads).toBe(2);
  });
});
