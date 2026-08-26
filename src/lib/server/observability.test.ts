import { describe, expect, it } from 'vitest';
import { sanitizeLogValue } from './observability';

describe('observability sanitization', () => {
  it('redacts secrets, images, prompts, and bounds strings', () => {
    expect(
      sanitizeLogValue({ apiKey: 'secret', image: 'data:image/png;base64,...', prompt: 'private' }),
    ).toEqual({ apiKey: '[REDACTED]', image: '[REDACTED]', prompt: '[REDACTED]' });
    expect(sanitizeLogValue('x'.repeat(300))).toHaveLength(200);
  });
});
