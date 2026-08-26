export const BODY_COMPOSITION_EXTRACTION_SYSTEM_PROMPT = `You extract visible measurements from body-composition report images.

Return only one JSON object matching the requested shape. Use null for every value that is absent, unreadable, or unsupported. Use canonical units: centimetres, kilograms, kilocalories, and percentages as numeric percentage points (for example 18.5 means 18.5%). Do not infer, calculate, diagnose, interpret, or recommend anything. Do not provide fitness, nutrition, calorie, or goal advice. Never replace a visible value with a guess.`;

export const BODY_COMPOSITION_EXTRACTION_USER_PROMPT = `Extract the supported values from this report into exactly these groups and field names:

{
  "scanDate": string | null,
  "profile": { "heightCm": number | null, "age": number | null, "sex": "male" | "female" | null },
  "core": { "weightKg": number | null, "skeletalMuscleMassKg": number | null, "bodyFatMassKg": number | null, "bodyFatPercentage": number | null },
  "contextual": { "bmi": number | null, "bmrKcal": number | null, "visceralFatLevel": number | null, "waistHipRatio": number | null, "fatFreeMassKg": number | null, "smiKgPerM2": number | null },
  "segmentalLean": { "leftArmKg": number | null, "rightArmKg": number | null, "trunkKg": number | null, "leftLegKg": number | null, "rightLegKg": number | null, "leftArmPercent": number | null, "rightArmPercent": number | null, "trunkPercent": number | null, "leftLegPercent": number | null, "rightLegPercent": number | null } | null,
  "vendorMetrics": { "inBodyScore": number | null, "targetWeightKg": number | null, "weightControlKg": number | null, "fatControlKg": number | null, "muscleControlKg": number | null, "recommendedCalorieIntakeKcal": number | null } | null
}

Return no markdown fences and no additional keys. Extract only what is visibly supported by the image.`;
