'use client';

import { useEffect, useState } from 'react';
import { Check, Flame, RefreshCw } from 'lucide-react';

import { trackEvent } from '@/lib/analytics';
import { MealCapture } from '@/components/meal-capture';
import { MealHistory } from '@/components/meal-history';
import { useDailyNutrition } from '@/components/nutrition-data';
import { NutritionProgress } from '@/components/nutrition-progress';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  buildNutritionMetrics,
  formatBalance,
  formatDailyHeading,
  formatNumber,
  getTargetStatusMessage,
} from '@/lib/nutrition/presentation';

export function DailyNutrition() {
  const { date, timezone, data, loading, error, refresh } = useDailyNutrition();
  const [completeError, setCompleteError] = useState('');
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    trackEvent('nutrition_screen_viewed');
  }, []);

  async function completeDay() {
    if (!date || data?.report.trackingState === 'COMPLETE') return;
    setCompleting(true);
    setCompleteError('');
    try {
      const response = await fetch(
        `/api/nutrition/daily/complete?date=${date}&timezone=${encodeURIComponent(timezone)}`,
        {
          method: 'POST',
        },
      );
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(result?.error || 'Could not finish today’s log.');
      }
      trackEvent('day_completed');
      refresh();
    } catch (reason) {
      setCompleteError(reason instanceof Error ? reason.message : 'Could not finish today’s log.');
    } finally {
      setCompleting(false);
    }
  }

  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Today
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-primary">Daily Nutrition</h1>
        <p className="mt-2 text-base leading-7 text-muted-foreground">
          {date && timezone ? formatDailyHeading(date, timezone) : 'Your food and energy overview'}
        </p>
      </section>

      {loading && <DailyNutritionLoading />}

      {!loading && error && (
        <Card className="space-y-4 border-destructive/30 p-5" role="alert">
          <div>
            <h2 className="font-semibold text-primary">Nutrition data unavailable</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{error}</p>
          </div>
          <Button variant="outline" onClick={refresh}>
            <RefreshCw size={17} /> Try again
          </Button>
        </Card>
      )}

      {!loading && !error && data && (
        <>
          <Card className="space-y-5 border-primary/20 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Daily totals
                </p>
                <h2 className="mt-1 text-xl font-semibold text-primary">
                  {data.report.trackingState === 'COMPLETE' ? 'Day complete' : 'Open log'}
                </h2>
              </div>
              {data.report.trackingState === 'COMPLETE' && (
                <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
                  <Check size={14} /> Done
                </span>
              )}
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {buildNutritionMetrics(data.report).map((metric) => (
                <NutritionProgress key={metric.label} metric={metric} />
              ))}
            </div>
            <p className="rounded-md bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
              {getTargetStatusMessage(data.report)}
            </p>
          </Card>

          <section aria-labelledby="add-meal-heading" className="space-y-3">
            <div>
              <h2
                id="add-meal-heading"
                className="text-xl font-semibold uppercase tracking-wide text-primary"
              >
                Add meal
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Photo or manual entry, then review the estimate.
              </p>
            </div>
            <MealCapture onSaved={refresh} />
          </section>

          <section aria-labelledby="meal-history-heading" className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <h2
                id="meal-history-heading"
                className="text-xl font-semibold uppercase tracking-wide text-primary"
              >
                Meal history
              </h2>
              <span className="text-sm text-muted-foreground">
                {data.meals.length} {data.meals.length === 1 ? 'meal' : 'meals'}
              </span>
            </div>
            <MealHistory meals={data.meals} timezone={timezone} onChanged={refresh} />
          </section>

          <Card className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Energy balance
                </p>
                <h2 className="mt-1 text-xl font-semibold text-primary">Current estimate</h2>
              </div>
              <Flame className="text-muted-foreground" size={21} aria-hidden="true" />
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Estimated expenditure</dt>
                <dd className="font-semibold text-primary">
                  {data.report.estimatedTdeeKcal === null
                    ? 'Not available'
                    : `~${formatNumber(data.report.estimatedTdeeKcal)} kcal`}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">Food intake</dt>
                <dd className="font-semibold text-primary">
                  {formatNumber(data.report.caloriesKcal)} kcal
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3">
                <dt className="font-semibold text-primary">Current estimated balance</dt>
                <dd className="font-semibold text-primary">
                  {formatBalance(data.report.energyBalanceKcal)}
                </dd>
              </div>
            </dl>
            <p className="text-sm leading-6 text-muted-foreground">
              Expenditure and meal values are estimates. A negative balance is not a score or a
              reason to skip food.
            </p>
          </Card>

          {completeError && <p className="text-sm text-destructive">{completeError}</p>}
          <Button
            className="w-full"
            variant={data.report.trackingState === 'COMPLETE' ? 'secondary' : 'default'}
            onClick={completeDay}
            disabled={completing || data.report.trackingState === 'COMPLETE'}
          >
            {completing
              ? 'Saving day…'
              : data.report.trackingState === 'COMPLETE'
                ? 'Done logging'
                : 'Done'}
          </Button>
        </>
      )}
    </div>
  );
}

function DailyNutritionLoading() {
  return (
    <div className="space-y-6" aria-label="Loading daily nutrition" role="status">
      <Card className="space-y-5 p-5 sm:p-6">
        <div className="h-6 w-40 animate-pulse rounded bg-muted" />
        <div className="grid gap-6 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="space-y-2">
              <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              <div className="h-8 w-36 animate-pulse rounded bg-muted" />
              <div className="h-2 w-full animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </Card>
      <Card className="h-36 animate-pulse bg-muted/60 p-5" />
    </div>
  );
}
