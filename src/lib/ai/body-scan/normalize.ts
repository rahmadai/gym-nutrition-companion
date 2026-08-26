import type { BodyCompositionExtraction } from '../schemas/body-composition';

function round(value: number | null, decimals: number): number | null {
  if (value === null) return null;
  const factor = 10 ** decimals;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Normalize already-validated values to stable display/storage precision.
 * This intentionally performs no calculations and never fills a missing field.
 */
export function normalizeBodyComposition(
  extraction: BodyCompositionExtraction,
): BodyCompositionExtraction {
  return {
    scanDate: extraction.scanDate?.trim() ?? null,
    profile: {
      heightCm: round(extraction.profile.heightCm, 1),
      age: extraction.profile.age,
      sex: extraction.profile.sex,
    },
    core: {
      weightKg: round(extraction.core.weightKg, 2),
      skeletalMuscleMassKg: round(extraction.core.skeletalMuscleMassKg, 2),
      bodyFatMassKg: round(extraction.core.bodyFatMassKg, 2),
      bodyFatPercentage: round(extraction.core.bodyFatPercentage, 2),
    },
    contextual: {
      bmi: round(extraction.contextual.bmi, 2),
      bmrKcal: round(extraction.contextual.bmrKcal, 0),
      visceralFatLevel: round(extraction.contextual.visceralFatLevel, 2),
      waistHipRatio: round(extraction.contextual.waistHipRatio, 2),
      fatFreeMassKg: round(extraction.contextual.fatFreeMassKg, 2),
      smiKgPerM2: round(extraction.contextual.smiKgPerM2, 2),
    },
    segmentalLean: extraction.segmentalLean
      ? {
          leftArmKg: round(extraction.segmentalLean.leftArmKg, 2),
          rightArmKg: round(extraction.segmentalLean.rightArmKg, 2),
          trunkKg: round(extraction.segmentalLean.trunkKg, 2),
          leftLegKg: round(extraction.segmentalLean.leftLegKg, 2),
          rightLegKg: round(extraction.segmentalLean.rightLegKg, 2),
          leftArmPercent: round(extraction.segmentalLean.leftArmPercent, 2),
          rightArmPercent: round(extraction.segmentalLean.rightArmPercent, 2),
          trunkPercent: round(extraction.segmentalLean.trunkPercent, 2),
          leftLegPercent: round(extraction.segmentalLean.leftLegPercent, 2),
          rightLegPercent: round(extraction.segmentalLean.rightLegPercent, 2),
        }
      : null,
    vendorMetrics: extraction.vendorMetrics
      ? {
          inBodyScore: round(extraction.vendorMetrics.inBodyScore, 1),
          targetWeightKg: round(extraction.vendorMetrics.targetWeightKg, 2),
          weightControlKg: round(extraction.vendorMetrics.weightControlKg, 2),
          fatControlKg: round(extraction.vendorMetrics.fatControlKg, 2),
          muscleControlKg: round(extraction.vendorMetrics.muscleControlKg, 2),
          recommendedCalorieIntakeKcal: round(
            extraction.vendorMetrics.recommendedCalorieIntakeKcal,
            0,
          ),
        }
      : null,
  };
}
