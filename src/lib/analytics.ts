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

/** Optional, non-blocking boundary. A host can inject a sink without a vendor dependency. */
export function trackEvent(name: AnalyticsEvent, properties?: Record<string, unknown>) {
  try {
    const sink = (globalThis as { __aiServerAnalytics?: (event: unknown) => void })
      .__aiServerAnalytics;
    sink?.({ name, properties });
  } catch {
    /* Analytics must never affect the user flow. */
  }
}
