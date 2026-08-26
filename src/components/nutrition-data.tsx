'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import {
  fetchDailyNutrition,
  getBrowserLocalDate,
  getBrowserTimezone,
  type DailyNutritionData,
} from '@/lib/nutrition/client';

export type NutritionDataState = {
  date: string;
  timezone: string;
  data: DailyNutritionData | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

const browserContext =
  typeof window === 'undefined'
    ? null
    : (() => {
        const timezone = getBrowserTimezone();
        return { timezone, date: getBrowserLocalDate(timezone) };
      })();
const subscribeToBrowserContext = () => () => undefined;
const getBrowserContext = () => browserContext;
const getServerContext = () => null;

export function useDailyNutrition(): NutritionDataState {
  const context = useSyncExternalStore(
    subscribeToBrowserContext,
    getBrowserContext,
    getServerContext,
  );
  const [data, setData] = useState<DailyNutritionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    if (!context) return;
    const controller = new AbortController();
    void fetchDailyNutrition(context.date, context.timezone, controller.signal)
      .then((result) => setData(result))
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error ? reason.message : 'Nutrition data could not be loaded.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [context, refreshToken]);

  const refresh = useCallback(() => {
    setError(null);
    setLoading(true);
    setRefreshToken((value) => value + 1);
  }, []);
  return {
    date: context?.date ?? '',
    timezone: context?.timezone ?? 'UTC',
    data,
    loading: !context || loading,
    error,
    refresh,
  };
}
