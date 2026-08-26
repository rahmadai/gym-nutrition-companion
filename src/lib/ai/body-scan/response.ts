import { z } from 'zod';

import {
  SparseBodyCompositionExtractionSchema,
  toCanonicalBodyComposition,
} from '../schemas/body-composition';
import type { BodyCompositionExtraction } from '../schemas/body-composition';

export class BodyCompositionResponseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'BodyCompositionResponseError';
  }
}

function unwrapJsonFence(response: string): string {
  const trimmed = response.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1]?.trim() ?? trimmed;
}

/** Parse and strictly validate model JSON; prose, unknown keys, and malformed values are rejected. */
export function parseBodyCompositionResponse(response: unknown): BodyCompositionExtraction {
  if (typeof response !== 'string' || response.trim().length === 0) {
    throw new BodyCompositionResponseError('The body-composition model returned no JSON.');
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(unwrapJsonFence(response)) as unknown;
  } catch (error) {
    throw new BodyCompositionResponseError('The body-composition model returned invalid JSON.', {
      cause: error,
    });
  }

  const parsed = SparseBodyCompositionExtractionSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new BodyCompositionResponseError(
      `The body-composition model returned an invalid schema: ${formatZodError(parsed.error)}`,
      { cause: parsed.error },
    );
  }

  return toCanonicalBodyComposition(parsed.data);
}

function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || 'response'}: ${issue.message}`)
    .join('; ');
}
