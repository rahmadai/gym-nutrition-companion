import { z } from 'zod';

import { getOpenRouterConfig, type OpenRouterConfig } from './config';
import { assertServerOnly } from './server-only';

export type SupportedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface AIImageInput {
  data: string | Uint8Array;
  mimeType: SupportedImageMimeType;
}

type TextContent = { type: 'text'; text: string };
type ImageContent = { type: 'image_url'; image_url: { url: string } };
type Message = {
  role: 'system' | 'user';
  content: string | Array<TextContent | ImageContent>;
};

interface CompletionRequest {
  model: string;
  messages: Message[];
  responseFormat?: { type: 'json_object' };
  signal?: AbortSignal;
}

const completionResponseSchema = z
  .object({
    choices: z
      .array(
        z.object({
          message: z.object({ content: z.string().nullable() }).passthrough(),
        }),
      )
      .min(1),
  })
  .passthrough();

export class OpenRouterError extends Error {
  readonly status?: number;

  constructor(message: string, options?: { status?: number; cause?: unknown }) {
    super(message, options);
    this.name = 'OpenRouterError';
    this.status = options?.status;
  }
}

export interface OpenRouterClient {
  analyzeImage(input: {
    image: AIImageInput;
    systemPrompt: string;
    userPrompt: string;
    signal?: AbortSignal;
  }): Promise<string>;
  generateText(input: {
    prompt: string;
    systemPrompt?: string;
    signal?: AbortSignal;
  }): Promise<string>;
}

function toDataUrl(image: AIImageInput): string {
  const base64 =
    typeof image.data === 'string'
      ? image.data.replace(/^data:[^;]+;base64,/, '')
      : Buffer.from(image.data).toString('base64');
  return `data:${image.mimeType};base64,${base64}`;
}

async function readErrorBody(response: Response): Promise<string> {
  try {
    const body = await response.text();
    return body.slice(0, 500);
  } catch {
    return 'No error details available.';
  }
}

class OpenRouterClientImpl implements OpenRouterClient {
  constructor(private readonly config: OpenRouterConfig) {
    assertServerOnly();
  }

  async analyzeImage(input: {
    image: AIImageInput;
    systemPrompt: string;
    userPrompt: string;
    signal?: AbortSignal;
  }): Promise<string> {
    return this.complete({
      model: this.config.imageModel,
      messages: [
        { role: 'system', content: input.systemPrompt },
        {
          role: 'user',
          content: [
            { type: 'text', text: input.userPrompt },
            { type: 'image_url', image_url: { url: toDataUrl(input.image) } },
          ],
        },
      ],
      responseFormat: { type: 'json_object' },
      signal: input.signal,
    });
  }

  async generateText(input: {
    prompt: string;
    systemPrompt?: string;
    signal?: AbortSignal;
  }): Promise<string> {
    return this.complete({
      model: this.config.textModel,
      messages: [
        ...(input.systemPrompt ? [{ role: 'system' as const, content: input.systemPrompt }] : []),
        { role: 'user', content: input.prompt },
      ],
      signal: input.signal,
    });
  }

  private async complete(request: CompletionRequest): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);
    const signal = request.signal
      ? AbortSignal.any([request.signal, controller.signal])
      : controller.signal;

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.model,
          messages: request.messages,
          ...(request.responseFormat ? { response_format: request.responseFormat } : {}),
        }),
        signal,
      });

      if (!response.ok) {
        throw new OpenRouterError(
          `OpenRouter request failed with status ${response.status}: ${await readErrorBody(response)}`,
          { status: response.status },
        );
      }

      const decoded: unknown = await response.json();
      const parsed = completionResponseSchema.safeParse(decoded);
      if (!parsed.success) {
        throw new OpenRouterError('OpenRouter returned an invalid completion response.', {
          cause: parsed.error,
        });
      }

      const content = parsed.data.choices[0]?.message.content;
      if (!content || content.trim().length === 0) {
        throw new OpenRouterError('OpenRouter returned an empty completion.');
      }
      return content;
    } catch (error) {
      if (error instanceof OpenRouterError) throw error;
      throw new OpenRouterError('OpenRouter request could not be completed.', { cause: error });
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createOpenRouterClient(
  config: OpenRouterConfig = getOpenRouterConfig(),
): OpenRouterClient {
  assertServerOnly();
  return new OpenRouterClientImpl(config);
}
