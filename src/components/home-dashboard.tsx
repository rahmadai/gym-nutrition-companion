'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

import { MealCapture } from '@/components/meal-capture';
import { useDailyNutrition } from '@/components/nutrition-data';
import { NutritionProgress } from '@/components/nutrition-progress';
import { TodayWorkoutCard } from '@/components/today-workout-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { RollingNutritionSummary } from '@/lib/nutrition/types';
import {
  buildNutritionMetrics,
  formatBalance,
  formatGrams,
  formatNumber,
  getTargetStatusMessage,
  mealTotals,
} from '@/lib/nutrition/presentation';
import { formatMealTime, mealTypeForTime } from '@/lib/nutrition/presentation';

export function HomeDashboard() {
  const nutrition = useDailyNutrition();
  const [weekly, setWeekly] = useState<RollingNutritionSummary | null>(null);

  useEffect(() => {
    if (!nutrition.date) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ endDate: nutrition.date, timezone: nutrition.timezone });
    void fetch(`/api/nutrition/weekly?${query}`, { signal: controller.signal })
      .then((response) =>
        response.ok ? (response.json() as Promise<RollingNutritionSummary>) : null,
      )
      .then((result) => {
        if (result) setWeekly(result);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [nutrition.date, nutrition.timezone]);

  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Today
        </p>
        <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight text-primary sm:text-4xl">
          Good morning
        </h1>
        <p className="text-base leading-7 text-muted-foreground">
          Here’s your next step for today.
        </p>
      </section>

      <TodayWorkoutCard />

      {nutrition.loading && <HomeNutritionLoading />}
      {!nutrition.loading && nutrition.error && (
        <Card className="space-y-4 border-destructive/30 p-5" role="alert">
          <div>
            <h2 className="font-semibold text-primary">Today’s nutrition is unavailable</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{nutrition.error}</p>
          </div>
          <Button variant="outline" onClick={nutrition.refresh}>
            Try again
          </Button>
        </Card>
      )}

      {!nutrition.loading && !nutrition.error && nutrition.data && (
        <>
          <Card className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">Today</h2>
              <Link href="/food" className="text-sm font-semibold text-primary">
                Details
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {buildNutritionMetrics(nutrition.data.report)
                .slice(0, 2)
                .map((metric) => (
                  <NutritionProgress key={metric.label} metric={metric} />
                ))}
            </div>
            <p className="rounded-md bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
              Today’s estimated balance:{' '}
              <strong className="font-semibold text-primary">
                {formatBalance(nutrition.data.report.energyBalanceKcal)}
              </strong>
            </p>
            <p className="text-sm text-muted-foreground">
              {getTargetStatusMessage(nutrition.data.report)}
            </p>
          </Card>

          <Card className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">Food</h2>
              <span className="text-sm text-muted-foreground">
                {formatNumber(nutrition.data.report.caloriesKcal)} kcal
              </span>
            </div>
            {nutrition.data.meals.length ? (
              <div className="divide-y divide-border/70">
                {nutrition.data.meals.map((meal) => {
                  const totals = mealTotals(meal.items);
                  return (
                    <div
                      key={meal.id}
                      className="flex min-h-14 items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-base">{meal.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {mealTypeForTime(meal.eatenAt, nutrition.timezone)} · Confirmed ·{' '}
                          {formatMealTime(meal.eatenAt, nutrition.timezone)}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm text-muted-foreground">
                        {formatNumber(totals.caloriesKcal)} kcal
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-md bg-muted p-4 text-sm leading-6 text-muted-foreground">
                No meals logged today yet.
              </p>
            )}
            <MealCapture compact onSaved={nutrition.refresh} />
          </Card>
        </>
      )}

      {!nutrition.loading && nutrition.error && (
        <Card className="space-y-4 p-5 sm:p-6">
          <div>
            <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">Food</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You can still log a meal while today’s summary reconnects.
            </p>
          </div>
          <MealCapture compact onSaved={nutrition.refresh} />
        </Card>
      )}

      <HomeWeeklyCard weekly={weekly} />

      <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-white/70 p-4 text-sm leading-6 text-muted-foreground backdrop-blur">
        <Sparkles className="mt-1 shrink-0 text-primary" size={18} aria-hidden="true" />
        <p>Keep today simple: complete your planned workout and log meals as you go.</p>
      </div>
    </div>
  );
}

function HomeWeeklyCard({ weekly }: { weekly: RollingNutritionSummary | null }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">This week</h2>
        <Link
          href="/progress"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
        >
          View progress <ArrowRight size={16} />
        </Link>
      </div>
      {!weekly?.reliable ? (
        <p className="mt-4 rounded-md bg-muted p-4 text-sm leading-6 text-muted-foreground">
          We need a few more complete days before we can reliably show your weekly nutrition trend.
        </p>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Average balance
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">
              {formatBalance(weekly.averageEnergyBalanceKcal)}
            </p>
          </div>
          <div className="rounded-md bg-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Average protein
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">
              {weekly.averageProteinG === null
                ? 'Not available'
                : formatGrams(weekly.averageProteinG)}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}

function HomeNutritionLoading() {
  return (
    <Card className="space-y-5 p-5 sm:p-6" aria-label="Loading today’s nutrition" role="status">
      <div className="h-6 w-24 animate-pulse rounded bg-muted" />
      <div className="grid gap-6 sm:grid-cols-2">
        {[1, 2].map((item) => (
          <div key={item} className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-8 w-36 animate-pulse rounded bg-muted" />
            <div className="h-2 w-full animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </Card>
  );
}
