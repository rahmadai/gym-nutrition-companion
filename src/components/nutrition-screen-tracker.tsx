'use client';

import { useEffect } from 'react';

import { trackEvent } from '@/lib/analytics';

export function NutritionScreenTracker() {
  useEffect(() => {
    trackEvent('nutrition_screen_viewed');
  }, []);
  return null;
}
