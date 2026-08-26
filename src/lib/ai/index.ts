export {
  createOpenRouterClient,
  OpenRouterError,
  type AIImageInput,
  type OpenRouterClient,
  type SupportedImageMimeType,
} from './client';
export {
  DEFAULT_OPENROUTER_BASE_URL,
  DEFAULT_OPENROUTER_IMAGE_MODEL,
  DEFAULT_OPENROUTER_TEXT_MODEL,
  getOpenRouterConfig,
  type OpenRouterConfig,
} from './config';
export {
  BODY_COMPOSITION_MAX_IMAGE_BYTES,
  extractBodyComposition,
  SUPPORTED_BODY_COMPOSITION_IMAGE_TYPES,
  validateBodyCompositionImage,
  BodyCompositionImageError,
  type BodyCompositionImage,
  type ExtractBodyCompositionOptions,
} from './body-scan/extract';
export { normalizeBodyComposition } from './body-scan/normalize';
export { BodyCompositionResponseError, parseBodyCompositionResponse } from './body-scan/response';
export {
  BodyCompositionExtractionSchema,
  SparseBodyCompositionExtractionSchema,
  toCanonicalBodyComposition,
  type BodyCompositionExtraction,
  type SparseBodyCompositionExtraction,
} from './schemas/body-composition';

export {
  analyzeFoodImage,
  parseFoodAnalysisResponse,
  FoodAnalysisResponseError,
} from './food-analysis';
export {
  calculateFoodTotals,
  foodAnalysisItemSchema,
  foodAnalysisSchema,
  scaleFoodAnalysisItem,
  type FoodAnalysis,
  type FoodAnalysisItem,
} from './schemas/food-analysis';
