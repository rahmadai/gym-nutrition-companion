import type { GoalType } from './validation';

export type PlanTargetInput = {
  age: number;
  sex: 'female' | 'male' | 'intersex' | 'prefer_not_to_say';
  heightCm: number;
  weightKg: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'high';
  goalType: GoalType;
};

export type PlanTargets = {
  estimatedBmrKcal: number;
  estimatedTdeeKcal: number;
  calorieTargetKcal: number;
  proteinTargetG: number;
  calculationMethod: 'mifflin-st-jeor';
  calculationVersion: '1';
};

/**
 * Small deterministic starting-point calculation for the Plan Ready screen.
 * It deliberately does not use vendor-recommended scan calories.
 */
export function calculatePlanTargets(input: PlanTargetInput): PlanTargets {
  const sexAdjustment = input.sex === 'male' ? 5 : input.sex === 'female' ? -161 : -78;
  const estimatedBmrKcal = Math.round(
    10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + sexAdjustment,
  );
  const activityFactor = { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725 }[
    input.activityLevel
  ];
  const estimatedTdeeKcal = Math.round(estimatedBmrKcal * activityFactor);
  const goalAdjustment = {
    lose_fat: -300,
    build_muscle: 200,
    recomposition: -150,
    general_fitness: 0,
  }[input.goalType];
  const calorieTargetKcal = Math.max(1_200, estimatedTdeeKcal + goalAdjustment);
  const proteinMultiplier = input.goalType === 'general_fitness' ? 1.4 : 1.8;
  return {
    estimatedBmrKcal,
    estimatedTdeeKcal,
    calorieTargetKcal,
    proteinTargetG: Math.round(input.weightKg * proteinMultiplier),
    calculationMethod: 'mifflin-st-jeor',
    calculationVersion: '1',
  };
}
