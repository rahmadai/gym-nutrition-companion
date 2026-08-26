import type { ActivityLevel, NutritionProfile, NutritionTarget } from './types';

export const NUTRITION_POLICY_VERSION = '2';
export const NUTRITION_ALGORITHM_VERSION = '3';
export const NUTRITION_CONSTANTS = Object.freeze({
  activityMultipliers: {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    very_active: 1.725,
  } satisfies Record<ActivityLevel, number>,
  goalAdjustments: {
    lose_fat: { direction: -1, percentage: 0.15, minKcal: 250, maxKcal: 500 },
    build_muscle: { direction: 1, percentage: 0.08, minKcal: 150, maxKcal: 300 },
    recomposition: { direction: 0, percentage: 0, minKcal: 0, maxKcal: 0 },
    general_fitness: { direction: 0, percentage: 0, minKcal: 0, maxKcal: 0 },
  },
  proteinGPerKg: { lose_fat: 1.6, build_muscle: 1.6, recomposition: 1.6, general_fitness: 1.4 },
  fatGPerKg: 0.8,
  recentScanMaxAgeDays: 90,
});
export type BmrEvidence = {
  bmrKcal: number | null;
  confirmedAt: Date | string | null;
  sourceId?: string;
};
export type NutritionTargetInput = NutritionProfile & {
  now?: Date;
  confirmedBodyScan?: BmrEvidence | null;
};
function validBmr(
  evidence: BmrEvidence | null | undefined,
  now: Date,
): evidence is BmrEvidence & { bmrKcal: number; confirmedAt: Date | string } {
  if (
    !evidence ||
    evidence.bmrKcal === null ||
    !Number.isFinite(evidence.bmrKcal) ||
    evidence.bmrKcal < 500 ||
    evidence.bmrKcal > 5000 ||
    !evidence.confirmedAt
  )
    return false;
  const time = new Date(evidence.confirmedAt).getTime();
  return (
    Number.isFinite(time) &&
    time <= now.getTime() &&
    now.getTime() - time <= NUTRITION_CONSTANTS.recentScanMaxAgeDays * 86400000
  );
}
function mifflinBmr(profile: NutritionProfile): number {
  const sexAdjustment = profile.sex === 'male' ? 5 : profile.sex === 'female' ? -161 : -78;
  return Math.round(
    10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + sexAdjustment,
  );
}
function goalAdjustmentKcal(
  goalType: NutritionProfile['goalType'],
  tdeeKcal: number,
): number {
  const policy = NUTRITION_CONSTANTS.goalAdjustments[goalType];
  if (policy.direction === 0) return 0;
  const adjustment = Math.min(
    policy.maxKcal,
    Math.max(policy.minKcal, Math.round(tdeeKcal * policy.percentage)),
  );
  return policy.direction * adjustment;
}
export function calculateNutritionTarget(input: NutritionTargetInput): NutritionTarget {
  const now = input.now ?? new Date();
  const scanEvidence = input.confirmedBodyScan;
  const scan = validBmr(scanEvidence, now);
  const bmrKcal = scan ? Math.round(scanEvidence.bmrKcal) : mifflinBmr(input);
  const bmrSource = scan ? 'confirmed_body_scan' : 'mifflin-st-jeor';
  const tdeeKcal = Math.round(
    bmrKcal * NUTRITION_CONSTANTS.activityMultipliers[input.activityLevel],
  );
  const provenance = {
    source: 'calculated' as const,
    sourceId: scan ? scanEvidence.sourceId : undefined,
    algorithmVersion: NUTRITION_ALGORITHM_VERSION,
    policyVersion: NUTRITION_POLICY_VERSION,
    calculatedAt: now,
  };
  if (input.age < 18)
    return {
      bmrKcal: null,
      tdeeKcal: null,
      calorieTargetKcal: null,
      proteinTargetG: null,
      carbsTargetG: null,
      fatTargetG: null,
      status: 'review_required',
      bmrSource: null,
      provenance,
    };
  const calorieTargetKcal = tdeeKcal + goalAdjustmentKcal(input.goalType, tdeeKcal);
  const proteinTargetG = Math.round(
    input.weightKg * NUTRITION_CONSTANTS.proteinGPerKg[input.goalType],
  );
  const fatTargetG = Math.round(input.weightKg * NUTRITION_CONSTANTS.fatGPerKg);
  const carbsTargetG = Math.max(
    0,
    Math.round((calorieTargetKcal - proteinTargetG * 4 - fatTargetG * 9) / 4),
  );
  return {
    bmrKcal,
    tdeeKcal,
    calorieTargetKcal,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
    status: 'ready',
    bmrSource,
    provenance,
  };
}
