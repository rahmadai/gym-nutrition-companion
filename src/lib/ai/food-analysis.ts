import { assertServerOnly } from './server-only';
import { createOpenRouterClient, type AIImageInput, type OpenRouterClient } from './client';
import {
  foodAnalysisSchema,
  calculateFoodTotals,
  scaleFoodAnalysisItem,
  type FoodAnalysis,
} from './schemas/food-analysis';
export { calculateFoodTotals, scaleFoodAnalysisItem } from './schemas/food-analysis';
import type { SupportedImageMimeType } from './client';

export const FOOD_IMAGE_TYPES: readonly SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];
export const FOOD_ANALYSIS_SYSTEM_PROMPT =
  'Identify visible foods and estimate portions. Return only JSON matching the schema. Never include totals; mark uncertainty with confidence and notes.';
export const FOOD_ANALYSIS_USER_PROMPT =
  'Analyze this meal image. Return mealName, items with name, estimatedPortionGrams, calories, proteinGrams, carbsGrams, fatGrams, confidence, and notes.';
export class FoodAnalysisResponseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'FoodAnalysisResponseError';
  }
}
function unwrap(value: string) {
  const m = value.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return m?.[1]?.trim() ?? value.trim();
}
export function parseFoodAnalysisResponse(response: unknown): FoodAnalysis {
  if (typeof response !== 'string' || !response.trim())
    throw new FoodAnalysisResponseError('The food-analysis model returned no JSON.');
  let decoded: unknown;
  try {
    decoded = JSON.parse(unwrap(response));
  } catch (cause) {
    throw new FoodAnalysisResponseError('The food-analysis model returned invalid JSON.', {
      cause,
    });
  }
  const parsed = foodAnalysisSchema.safeParse(decoded);
  if (!parsed.success)
    throw new FoodAnalysisResponseError(
      'The food-analysis model returned an invalid food estimate.',
      { cause: parsed.error },
    );
  return parsed.data;
}
export async function analyzeFoodImage(
  input: AIImageInput,
  options?: { provider?: Pick<OpenRouterClient, 'analyzeImage'>; signal?: AbortSignal },
) {
  assertServerOnly();
  const response = await (options?.provider ?? createOpenRouterClient()).analyzeImage({
    image: input,
    systemPrompt: FOOD_ANALYSIS_SYSTEM_PROMPT,
    userPrompt: FOOD_ANALYSIS_USER_PROMPT,
    signal: options?.signal,
  });
  return parseFoodAnalysisResponse(response);
}
