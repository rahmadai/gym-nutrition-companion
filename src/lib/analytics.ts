'use client';

export type AnalyticsEvent =
  | 'setup_target_generated'
  | 'food_upload_started'
  | 'food_upload_failed'
  | 'food_analysis_started'
  | 'food_analysis_failed'
  | 'food_item_edited'
  | 'food_item_added'
  | 'food_item_removed'
  | 'meal_confirmed'
  | 'meal_manual'
  | 'meal_deleted'
  | 'day_completed'
  | 'nutrition_screen_viewed';

const PRIVATE_PROPERTY =
  /(api[-_]?key|authorization|cookie|token|secret|password|image|payload|prompt|completion|raw|base64|datauri|storagekey|email|name)/i;

function sanitizeProperties(properties: Record<string, unknown> | undefined) {
  if (!properties) return undefined;
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([key]) => !PRIVATE_PROPERTY.test(key))
      .slice(0, 20)
      .map(([key, value]) => [
        key,
        typeof value === 'string'
          ? value.slice(0, 100)
          : typeof value === 'number' || typeof value === 'boolean'
            ? value
            : Array.isArray(value) &&
                value.every((item) => ['string', 'number', 'boolean'].includes(typeof item))
              ? value.slice(0, 20)
              : undefined,
      ])
      .filter(([, value]) => value !== undefined),
  );
}

/** Optional, non-blocking boundary. A host can inject a sink without a vendor dependency. */
export function trackEvent(name: AnalyticsEvent, properties?: Record<string, unknown>) {
  try {
    const sink = (globalThis as { __aiServerAnalytics?: (event: unknown) => void })
      .__aiServerAnalytics;
    sink?.({ name, properties: sanitizeProperties(properties) });
  } catch {
    /* Analytics must never affect the user flow. */
  }
}
