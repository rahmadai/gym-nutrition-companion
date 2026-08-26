import { afterEach, describe, expect, it } from 'vitest';
import { trackEvent } from './analytics';

afterEach(() => {
  delete (globalThis as { __aiServerAnalytics?: unknown }).__aiServerAnalytics;
});

describe('optional analytics boundary', () => {
  it('sends bounded, non-sensitive event properties', () => {
    let received: unknown;
    (globalThis as { __aiServerAnalytics?: (event: unknown) => void }).__aiServerAnalytics = (
      event,
    ) => {
      received = event;
    };
    trackEvent('food_upload_started', {
      mimeType: 'image/jpeg',
      fields: ['name'],
      image: 'private image data',
      email: 'person@example.com',
      long: 'x'.repeat(200),
    });
    expect(received).toEqual({
      name: 'food_upload_started',
      properties: { mimeType: 'image/jpeg', fields: ['name'], long: 'x'.repeat(100) },
    });
  });

  it('does not throw when no sink or a sink failure exists', () => {
    expect(() => trackEvent('day_completed')).not.toThrow();
    (globalThis as { __aiServerAnalytics?: () => void }).__aiServerAnalytics = () => {
      throw new Error('optional sink unavailable');
    };
    expect(() => trackEvent('day_completed')).not.toThrow();
  });
});
