import type { ActivityLevel, NutritionProfile, NutritionTarget } from './types';

export const NUTRITION_POLICY_VERSION = '1';
export const NUTRITION_ALGORITHM_VERSION = '2';
export const NUTRITION_CONSTANTS = Object.freeze({
  activityMultipliers: {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    very_active: 1.725,
  } satisfies Record<ActivityLevel, number>,
  goalAdjustmentsKcal: {
    lose_fat: -300,
    build_muscle: 200,
    recomposition: -150,
    general_fitness: 0,
  },
  minimumAdultCaloriesKcal: 1200,
  proteinGPerKg: { lose_fat: 1.8, build_muscle: 1.8, recomposition: 1.8, general_fitness: 1.4 },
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
  const calorieTargetKcal = Math.max(
    NUTRITION_CONSTANTS.minimumAdultCaloriesKcal,
    tdeeKcal + NUTRITION_CONSTANTS.goalAdjustmentsKcal[input.goalType],
  );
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
