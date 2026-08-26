import { describe, expect, it } from 'vitest';

import { calculateNutritionTarget, NUTRITION_CONSTANTS } from './engine';
import { nutritionProfileSchema } from './types';

const profile = {
  age: 31,
  sex: 'female' as const,
  heightCm: 175,
  weightKg: 68.4,
  activityLevel: 'moderate' as const,
  goalType: 'recomposition' as const,
};

describe('nutrition engine', () => {
  it('uses the recent confirmed scan BMR before Mifflin-St Jeor', () => {
    const target = calculateNutritionTarget({
      ...profile,
      now: new Date('2026-08-26T00:00:00Z'),
      confirmedBodyScan: { bmrKcal: 1600, confirmedAt: '2026-08-01T00:00:00Z', sourceId: 'scan-1' },
    });
    expect(target.bmrKcal).toBe(1600);
    expect(target.bmrSource).toBe('confirmed_body_scan');
    expect(target.provenance.sourceId).toBe('scan-1');
  });

  it('falls back for stale or invalid scan evidence and normalizes legacy high activity', () => {
    const parsed = nutritionProfileSchema.parse({ ...profile, activityLevel: 'high' });
    expect(parsed.activityLevel).toBe('very_active');
    const target = calculateNutritionTarget({
      ...parsed,
      now: new Date('2026-08-26T00:00:00Z'),
      confirmedBodyScan: { bmrKcal: 99999, confirmedAt: '2026-01-01T00:00:00Z' },
    });
    expect(target.bmrSource).toBe('mifflin-st-jeor');
    expect(target.tdeeKcal).toBe(
      Math.round(1462 * NUTRITION_CONSTANTS.activityMultipliers.very_active),
    );
  });

  it('withholds automated targets for under-18 profiles', () => {
    const target = calculateNutritionTarget({ ...profile, age: 17 });
    expect(target.status).toBe('review_required');
    expect(target.calorieTargetKcal).toBeNull();
    expect(target.proteinTargetG).toBeNull();
  });

  it('calculates auditable macros and applies conservative bounds', () => {
    const target = calculateNutritionTarget({ ...profile, goalType: 'lose_fat' });
    expect(target.calorieTargetKcal).toBeGreaterThanOrEqual(1200);
    expect(target.proteinTargetG).toBe(123);
    expect(target.fatTargetG).toBe(55);
    expect(target.carbsTargetG).toBe(245);
    expect(target.provenance.algorithmVersion).toBe('2');
  });
});
