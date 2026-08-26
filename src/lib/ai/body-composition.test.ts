import { describe, expect, it } from 'vitest';

import {
  BodyCompositionExtractionSchema,
  BodyCompositionResponseError,
  extractBodyComposition,
  normalizeBodyComposition,
  parseBodyCompositionResponse,
  type BodyCompositionExtraction,
} from './index';

const fullExtraction: BodyCompositionExtraction = {
  scanDate: '2026-08-26',
  profile: { heightCm: 175.2, age: 31, sex: 'female' },
  core: {
    weightKg: 68.4,
    skeletalMuscleMassKg: 26.1,
    bodyFatMassKg: 18.2,
    bodyFatPercentage: 26.6,
  },
  contextual: {
    bmi: 22.3,
    bmrKcal: 1_485,
    visceralFatLevel: 7,
    waistHipRatio: 0.82,
    fatFreeMassKg: 50.2,
    smiKgPerM2: 7.9,
  },
  segmentalLean: {
    leftArmKg: 2.4,
    rightArmKg: 2.5,
    trunkKg: 21.5,
    leftLegKg: 8.1,
    rightLegKg: 8.2,
    leftArmPercent: 102.1,
    rightArmPercent: 104.4,
    trunkPercent: 98.8,
    leftLegPercent: 106.2,
    rightLegPercent: 107.1,
  },
  vendorMetrics: {
    inBodyScore: 81,
    targetWeightKg: 65.7,
    weightControlKg: -2.7,
    fatControlKg: -3.9,
    muscleControlKg: 1.2,
    recommendedCalorieIntakeKcal: 2_103,
  },
};

describe('BodyCompositionExtractionSchema', () => {
  it('preserves core, contextual, segmental, and vendor distinctions', () => {
    const result = BodyCompositionExtractionSchema.safeParse(fullExtraction);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.core.weightKg).toBe(68.4);
      expect(result.data.contextual.bmrKcal).toBe(1_485);
      expect(result.data.segmentalLean?.leftArmPercent).toBe(102.1);
      expect(result.data.vendorMetrics?.recommendedCalorieIntakeKcal).toBe(2_103);
    }
  });

  it('rejects unknown keys and non-canonical numeric values', () => {
    expect(
      BodyCompositionExtractionSchema.safeParse({
        ...fullExtraction,
        unexpected: 123,
      }).success,
    ).toBe(false);
    expect(
      BodyCompositionExtractionSchema.safeParse({
        ...fullExtraction,
        core: { ...fullExtraction.core, weightKg: '68.4' },
      }).success,
    ).toBe(false);
  });
});

describe('parseBodyCompositionResponse', () => {
  it('parses fenced sparse JSON and fills only unsupported fields with null', () => {
    const parsed = parseBodyCompositionResponse(
      '```json\n{"core":{"weightKg":68.4,"bodyFatPercentage":26.6}}\n```',
    );

    expect(parsed.core.weightKg).toBe(68.4);
    expect(parsed.core.bodyFatPercentage).toBe(26.6);
    expect(parsed.profile).toEqual({ heightCm: null, age: null, sex: null });
    expect(parsed.segmentalLean).toBeNull();
    expect(parsed.vendorMetrics).toBeNull();
  });

  it('rejects prose, unknown fields, and malformed values', () => {
    expect(() => parseBodyCompositionResponse('The weight is 68.4 kg.')).toThrow(
      BodyCompositionResponseError,
    );
    expect(() => parseBodyCompositionResponse('{"core":{"weightKg":-2}}')).toThrow(
      BodyCompositionResponseError,
    );
    expect(() =>
      parseBodyCompositionResponse('{"core":{"weightKg":68.4,"calories":2000}}'),
    ).toThrow(BodyCompositionResponseError);
  });
});

describe('normalizeBodyComposition', () => {
  it('normalizes precision without deriving missing values or changing signed controls', () => {
    const normalized = normalizeBodyComposition({
      ...fullExtraction,
      scanDate: ' 2026-08-26 ',
      core: { ...fullExtraction.core, weightKg: 68.456, bodyFatPercentage: 26.678 },
      contextual: { ...fullExtraction.contextual, bmrKcal: 1485.6 },
      vendorMetrics: { ...fullExtraction.vendorMetrics!, fatControlKg: -3.946 },
      segmentalLean: null,
    });

    expect(normalized.scanDate).toBe('2026-08-26');
    expect(normalized.core.weightKg).toBe(68.46);
    expect(normalized.core.bodyFatPercentage).toBe(26.68);
    expect(normalized.contextual.bmrKcal).toBe(1486);
    expect(normalized.vendorMetrics?.fatControlKg).toBe(-3.95);
    expect(normalized.segmentalLean).toBeNull();
  });
});

describe('extractBodyComposition', () => {
  it('uses the injected vision provider and returns validated normalized data', async () => {
    let receivedPrompt = '';
    const result = await extractBodyComposition(
      { data: 'aGVsbG8=', mimeType: 'image/png' },
      {
        provider: {
          analyzeImage: async ({ userPrompt }) => {
            receivedPrompt = userPrompt;
            return '{"core":{"weightKg":68.456}}';
          },
        },
      },
    );

    expect(result.core.weightKg).toBe(68.46);
    expect(result.contextual.bmi).toBeNull();
    expect(receivedPrompt).toContain('segmentalLean');
  });
});
