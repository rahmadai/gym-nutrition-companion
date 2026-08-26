import { randomUUID } from 'node:crypto';

const REDACTED = '[REDACTED]';
const SECRET_KEY = /(api[-_]?key|authorization|cookie|token|secret|password)/i;
const PRIVATE_KEY = /(image|payload|prompt|completion|raw|base64|datauri|storagekey)/i;

export function newCorrelationId() {
  return randomUUID();
}

/** Keep operational logs useful without serializing secrets or user/model content. */
export function sanitizeLogValue(value: unknown, key = ''): unknown {
  if (SECRET_KEY.test(key) || PRIVATE_KEY.test(key)) return REDACTED;
  if (value instanceof Error) return { name: value.name, message: value.message.slice(0, 200) };
  if (typeof value === 'string') return value.slice(0, 200);
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => sanitizeLogValue(item));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 50)
        .map(([childKey, childValue]) => [childKey, sanitizeLogValue(childValue, childKey)]),
    );
  return value;
}

export function logOperationalEvent(event: string, details: Record<string, unknown>) {
  console.info(JSON.stringify(sanitizeLogValue({ event, ...details })));
}

export type AiTelemetry = {
  provider: string;
  model: string;
  feature: string;
  correlationId: string;
  durationMs: number;
  success: boolean;
  schemaValidation: 'passed' | 'failed' | 'not_applicable';
  tokenUsage?: { prompt?: number; completion?: number; total?: number };
  cost?: number;
  error?: { name: string; message: string };
};

export function logAiTelemetry(event: AiTelemetry) {
  const method = event.success === false ? console.warn : console.info;
  method(JSON.stringify(sanitizeLogValue({ event: 'ai.food_analysis', ...event })));
}
