import { describe, expect, it } from 'vitest';

import { formatBalance, mealTypeForTime, progressPercent } from './presentation';

describe('nutrition presentation helpers', () => {
  it('formats balances neutrally, including unavailable data', () => {
    expect(formatBalance(-510)).toBe('−510 kcal');
    expect(formatBalance(125)).toBe('+125 kcal');
    expect(formatBalance(null)).toBe('Not available');
  });

  it('bounds progress without inventing a target', () => {
    expect(progressPercent(50, 100)).toBe(50);
    expect(progressPercent(150, 100)).toBe(100);
    expect(progressPercent(50, null)).toBe(0);
  });

  it('groups meal history into local meal types', () => {
    expect(mealTypeForTime('2026-08-26T02:00:00Z', 'UTC')).toBe('Breakfast');
    expect(mealTypeForTime('2026-08-26T12:00:00Z', 'UTC')).toBe('Lunch');
    expect(mealTypeForTime('2026-08-26T16:00:00Z', 'UTC')).toBe('Snack');
    expect(mealTypeForTime('2026-08-26T20:00:00Z', 'UTC')).toBe('Dinner');
  });
});
