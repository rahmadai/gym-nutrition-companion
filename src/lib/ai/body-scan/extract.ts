import { assertServerOnly } from '../server-only';
import {
  createOpenRouterClient,
  type AIImageInput,
  type OpenRouterClient,
  type SupportedImageMimeType,
} from '../client';
import type { BodyCompositionExtraction } from '../schemas/body-composition';
import { normalizeBodyComposition } from './normalize';
import {
  BODY_COMPOSITION_EXTRACTION_SYSTEM_PROMPT,
  BODY_COMPOSITION_EXTRACTION_USER_PROMPT,
} from './prompt';
import { parseBodyCompositionResponse } from './response';

export const BODY_COMPOSITION_MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const SUPPORTED_BODY_COMPOSITION_IMAGE_TYPES: readonly SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export interface BodyCompositionImage extends AIImageInput {}

export class BodyCompositionImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BodyCompositionImageError';
  }
}

function imageByteLength(image: BodyCompositionImage): number {
  if (image.data instanceof Uint8Array) return image.data.byteLength;
  const encoded = image.data.replace(/^data:[^;]+;base64,/, '').trim();
  if (!encoded || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded) || encoded.length % 4 === 1) return 0;
  return Buffer.from(encoded, 'base64').byteLength;
}

export function validateBodyCompositionImage(image: BodyCompositionImage): void {
  if (!SUPPORTED_BODY_COMPOSITION_IMAGE_TYPES.includes(image.mimeType)) {
    throw new BodyCompositionImageError('Unsupported body-composition image type.');
  }
  const bytes = imageByteLength(image);
  if (bytes === 0)
    throw new BodyCompositionImageError('The body-composition image is empty or invalid.');
  if (bytes > BODY_COMPOSITION_MAX_IMAGE_BYTES) {
    throw new BodyCompositionImageError('The body-composition image exceeds the 10 MB limit.');
  }
}

export interface ExtractBodyCompositionOptions {
  provider?: Pick<OpenRouterClient, 'analyzeImage'>;
  signal?: AbortSignal;
}

/** Extract visible report data only; the caller must still present it for user confirmation. */
export async function extractBodyComposition(
  image: BodyCompositionImage,
  options: ExtractBodyCompositionOptions = {},
): Promise<BodyCompositionExtraction> {
  assertServerOnly();
  validateBodyCompositionImage(image);

  const provider = options.provider ?? createOpenRouterClient();
  const response = await provider.analyzeImage({
    image,
    systemPrompt: BODY_COMPOSITION_EXTRACTION_SYSTEM_PROMPT,
    userPrompt: BODY_COMPOSITION_EXTRACTION_USER_PROMPT,
    signal: options.signal,
  });

  return normalizeBodyComposition(parseBodyCompositionResponse(response));
}
