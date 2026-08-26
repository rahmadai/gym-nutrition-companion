import { z } from 'zod';

const nullableFiniteNumber = z.number().finite().nullable();
const nullableNonNegativeNumber = z.number().finite().nonnegative().nullable();
const nullablePositiveNumber = z.number().finite().positive().nullable();

const profileSchema = z
  .object({
    heightCm: z.number().finite().positive().max(300).nullable(),
    age: z.number().int().finite().min(0).max(120).nullable(),
    sex: z.enum(['male', 'female']).nullable(),
  })
  .strict();

const coreSchema = z
  .object({
    weightKg: z.number().finite().positive().max(500).nullable(),
    skeletalMuscleMassKg: nullableNonNegativeNumber,
    bodyFatMassKg: nullableNonNegativeNumber,
    bodyFatPercentage: z.number().finite().min(0).max(100).nullable(),
  })
  .strict();

const contextualSchema = z
  .object({
    bmi: nullablePositiveNumber,
    bmrKcal: nullableNonNegativeNumber,
    visceralFatLevel: nullableNonNegativeNumber,
    waistHipRatio: nullablePositiveNumber,
    fatFreeMassKg: nullableNonNegativeNumber,
    smiKgPerM2: nullableNonNegativeNumber,
  })
  .strict();

const segmentalLeanSchema = z
  .object({
    leftArmKg: nullableNonNegativeNumber,
    rightArmKg: nullableNonNegativeNumber,
    trunkKg: nullableNonNegativeNumber,
    leftLegKg: nullableNonNegativeNumber,
    rightLegKg: nullableNonNegativeNumber,
    leftArmPercent: nullableNonNegativeNumber,
    rightArmPercent: nullableNonNegativeNumber,
    trunkPercent: nullableNonNegativeNumber,
    leftLegPercent: nullableNonNegativeNumber,
    rightLegPercent: nullableNonNegativeNumber,
  })
  .strict();

const vendorMetricsSchema = z
  .object({
    inBodyScore: z.number().finite().min(0).max(100).nullable(),
    targetWeightKg: nullableNonNegativeNumber,
    // Control values are allowed to be negative because vendors use them as
    // signed adjustments (for example, -4.2 kg of fat control).
    weightControlKg: nullableFiniteNumber,
    fatControlKg: nullableFiniteNumber,
    muscleControlKg: nullableFiniteNumber,
    recommendedCalorieIntakeKcal: nullableNonNegativeNumber,
  })
  .strict();

/** Canonical, fully-populated body-composition data used by the application. */
export const BodyCompositionExtractionSchema = z
  .object({
    scanDate: z.string().trim().min(1).nullable(),
    profile: profileSchema,
    core: coreSchema,
    contextual: contextualSchema,
    segmentalLean: segmentalLeanSchema.nullable(),
    vendorMetrics: vendorMetricsSchema.nullable(),
  })
  .strict();

export type BodyCompositionExtraction = z.infer<typeof BodyCompositionExtractionSchema>;

/**
 * Model responses may omit fields that are not visible. This sparse schema is
 * still strict about field names and value types; it is completed to the
 * canonical nullable shape only after parsing.
 */
const sparseProfileSchema = profileSchema.partial().strict();
const sparseCoreSchema = coreSchema.partial().strict();
const sparseContextualSchema = contextualSchema.partial().strict();
const sparseSegmentalLeanSchema = segmentalLeanSchema.partial().strict();
const sparseVendorMetricsSchema = vendorMetricsSchema.partial().strict();

export const SparseBodyCompositionExtractionSchema = z
  .object({
    scanDate: z.string().trim().min(1).nullable().optional(),
    profile: sparseProfileSchema.optional(),
    core: sparseCoreSchema.optional(),
    contextual: sparseContextualSchema.optional(),
    segmentalLean: sparseSegmentalLeanSchema.nullable().optional(),
    vendorMetrics: sparseVendorMetricsSchema.nullable().optional(),
  })
  .strict();

export type SparseBodyCompositionExtraction = z.infer<typeof SparseBodyCompositionExtractionSchema>;

const nullIfMissing = <T>(value: T | null | undefined): T | null => value ?? null;

/** Complete a validated sparse model object without deriving or inventing values. */
export function toCanonicalBodyComposition(
  sparse: SparseBodyCompositionExtraction,
): BodyCompositionExtraction {
  return BodyCompositionExtractionSchema.parse({
    scanDate: nullIfMissing(sparse.scanDate),
    profile: {
      heightCm: nullIfMissing(sparse.profile?.heightCm),
      age: nullIfMissing(sparse.profile?.age),
      sex: nullIfMissing(sparse.profile?.sex),
    },
    core: {
      weightKg: nullIfMissing(sparse.core?.weightKg),
      skeletalMuscleMassKg: nullIfMissing(sparse.core?.skeletalMuscleMassKg),
      bodyFatMassKg: nullIfMissing(sparse.core?.bodyFatMassKg),
      bodyFatPercentage: nullIfMissing(sparse.core?.bodyFatPercentage),
    },
    contextual: {
      bmi: nullIfMissing(sparse.contextual?.bmi),
      bmrKcal: nullIfMissing(sparse.contextual?.bmrKcal),
      visceralFatLevel: nullIfMissing(sparse.contextual?.visceralFatLevel),
      waistHipRatio: nullIfMissing(sparse.contextual?.waistHipRatio),
      fatFreeMassKg: nullIfMissing(sparse.contextual?.fatFreeMassKg),
      smiKgPerM2: nullIfMissing(sparse.contextual?.smiKgPerM2),
    },
    segmentalLean:
      sparse.segmentalLean === null || sparse.segmentalLean === undefined
        ? null
        : {
            leftArmKg: nullIfMissing(sparse.segmentalLean.leftArmKg),
            rightArmKg: nullIfMissing(sparse.segmentalLean.rightArmKg),
            trunkKg: nullIfMissing(sparse.segmentalLean.trunkKg),
            leftLegKg: nullIfMissing(sparse.segmentalLean.leftLegKg),
            rightLegKg: nullIfMissing(sparse.segmentalLean.rightLegKg),
            leftArmPercent: nullIfMissing(sparse.segmentalLean.leftArmPercent),
            rightArmPercent: nullIfMissing(sparse.segmentalLean.rightArmPercent),
            trunkPercent: nullIfMissing(sparse.segmentalLean.trunkPercent),
            leftLegPercent: nullIfMissing(sparse.segmentalLean.leftLegPercent),
            rightLegPercent: nullIfMissing(sparse.segmentalLean.rightLegPercent),
          },
    vendorMetrics:
      sparse.vendorMetrics === null || sparse.vendorMetrics === undefined
        ? null
        : {
            inBodyScore: nullIfMissing(sparse.vendorMetrics.inBodyScore),
            targetWeightKg: nullIfMissing(sparse.vendorMetrics.targetWeightKg),
            weightControlKg: nullIfMissing(sparse.vendorMetrics.weightControlKg),
            fatControlKg: nullIfMissing(sparse.vendorMetrics.fatControlKg),
            muscleControlKg: nullIfMissing(sparse.vendorMetrics.muscleControlKg),
            recommendedCalorieIntakeKcal: nullIfMissing(
              sparse.vendorMetrics.recommendedCalorieIntakeKcal,
            ),
          },
  });
}

export { contextualSchema, coreSchema, profileSchema, segmentalLeanSchema, vendorMetricsSchema };
