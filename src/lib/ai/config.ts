import { z } from 'zod';

import { assertServerOnly } from './server-only';

export const DEFAULT_OPENROUTER_IMAGE_MODEL = 'qwen/qwen3.7-flash';
export const DEFAULT_OPENROUTER_TEXT_MODEL = 'deepseek/deepseek-v4-flash-0731';
export const DEFAULT_OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

const openRouterConfigSchema = z
  .object({
    apiKey: z.string().min(1, 'OPENROUTER_API_KEY is required'),
    imageModel: z.string().min(1),
    textModel: z.string().min(1),
    baseUrl: z.string().url(),
    timeoutMs: z.number().int().positive().max(120_000),
  })
  .strict();

export type OpenRouterConfig = z.infer<typeof openRouterConfigSchema>;

export interface OpenRouterEnvironment {
  [key: string]: string | undefined;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_IMAGE_MODEL?: string;
  OPENROUTER_TEXT_MODEL?: string;
  OPENROUTER_BASE_URL?: string;
  OPENROUTER_TIMEOUT_MS?: string;
}

/** Read provider settings at call time so tests and server workers can configure them safely. */
export function getOpenRouterConfig(
  environment: OpenRouterEnvironment = process.env,
): OpenRouterConfig {
  assertServerOnly();

  return openRouterConfigSchema.parse({
    apiKey: environment.OPENROUTER_API_KEY,
    imageModel: environment.OPENROUTER_IMAGE_MODEL ?? DEFAULT_OPENROUTER_IMAGE_MODEL,
    textModel: environment.OPENROUTER_TEXT_MODEL ?? DEFAULT_OPENROUTER_TEXT_MODEL,
    baseUrl: environment.OPENROUTER_BASE_URL ?? DEFAULT_OPENROUTER_BASE_URL,
    timeoutMs: environment.OPENROUTER_TIMEOUT_MS
      ? Number(environment.OPENROUTER_TIMEOUT_MS)
      : 60_000,
  });
}

export { openRouterConfigSchema };
