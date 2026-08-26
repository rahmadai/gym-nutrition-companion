import type { GoalType } from './validation';
import { calculateNutritionTarget } from './nutrition/engine';

export type PlanTargetInput = {
  age: number;
  sex: 'female' | 'male' | 'intersex' | 'prefer_not_to_say';
  heightCm: number;
  weightKg: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'very_active' | 'high';
  goalType: GoalType;
};
export type PlanTargets = {
  estimatedBmrKcal: number;
  estimatedTdeeKcal: number;
  calorieTargetKcal: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  calculationMethod: 'mifflin-st-jeor';
  calculationVersion: '3';
};

/** Compatibility adapter for M1/M2 callers; policy lives in the nutrition engine. */
export function calculatePlanTargets(input: PlanTargetInput): PlanTargets {
  const target = calculateNutritionTarget({
    ...input,
    activityLevel: input.activityLevel === 'high' ? 'very_active' : input.activityLevel,
  });
  if (
    target.status !== 'ready' ||
    target.bmrKcal === null ||
    target.tdeeKcal === null ||
    target.calorieTargetKcal === null ||
    target.proteinTargetG === null ||
    target.carbsTargetG === null ||
    target.fatTargetG === null
  )
    throw new Error('Nutrition targets require adult profile data');
  return {
    estimatedBmrKcal: target.bmrKcal,
    estimatedTdeeKcal: target.tdeeKcal,
    calorieTargetKcal: target.calorieTargetKcal,
    proteinTargetG: target.proteinTargetG,
    carbsTargetG: target.carbsTargetG,
    fatTargetG: target.fatTargetG,
    calculationMethod: 'mifflin-st-jeor',
    calculationVersion: '3',
  };
}
