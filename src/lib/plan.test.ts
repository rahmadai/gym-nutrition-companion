import { describe, expect, it } from 'vitest';

import { calculatePlanTargets } from './plan';

describe('calculatePlanTargets', () => {
  it('creates auditable starting targets from profile, activity, and goal', () => {
    const targets = calculatePlanTargets({
      age: 31,
      sex: 'female',
      heightCm: 175,
      weightKg: 68.4,
      activityLevel: 'moderate',
      goalType: 'recomposition',
    });

    expect(targets.estimatedBmrKcal).toBe(1462);
    expect(targets.estimatedTdeeKcal).toBe(2266);
    expect(targets.calorieTargetKcal).toBe(2116);
    expect(targets.proteinTargetG).toBe(123);
    expect(targets.calculationMethod).toBe('mifflin-st-jeor');
  });

  it('does not accept or use vendor-recommended calories as an input', () => {
    const targets = calculatePlanTargets({
      age: 35,
      sex: 'male',
      heightCm: 180,
      weightKg: 80,
      activityLevel: 'light',
      goalType: 'lose_fat',
    });

    expect(targets.calorieTargetKcal).not.toBe(2303);
  });
});
