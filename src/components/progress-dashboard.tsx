'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Flame, Loader2, RotateCcw, Sparkles } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { getBrowserLocalDate, getBrowserTimezone } from '@/lib/nutrition/client';
import type { RollingNutritionSummary } from '@/lib/nutrition/types';
import { progressMetrics } from '@/lib/progress';

type WorkoutHistoryRow = { session: { startedAt: string; status: string } };
type OnboardingResult = { profile: { currentWeightKg: number } | null };

function formatNumber(value: number | null, digits = 0) {
  return value === null ? '—' : value.toLocaleString(undefined, { maximumFractionDigits: digits });
}

function formatBalance(value: number | null) {
  if (value === null) return '—';
  return `${value > 0 ? '+' : ''}${formatNumber(value)}`;
}

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  const body = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? 'Progress data could not be loaded.');
  return body;
}

export function ProgressDashboard() {
  const [weekly, setWeekly] = useState<RollingNutritionSummary | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutHistoryRow[]>([]);
  const [weight, setWeight] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const timezone = useMemo(() => getBrowserTimezone(), []);
  const endDate = useMemo(() => getBrowserLocalDate(timezone), [timezone]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams({ endDate, timezone });
      const [weeklyResult, workoutsResult, onboardingResult] = await Promise.all([
        readJson<RollingNutritionSummary>(`/api/nutrition/weekly?${query}`),
        readJson<WorkoutHistoryRow[]>('/api/workouts/history'),
        readJson<OnboardingResult>('/api/onboarding'),
      ]);
      setWeekly(weeklyResult);
      setWorkouts(workoutsResult);
      setWeight(onboardingResult.profile?.currentWeightKg ?? null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Progress data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [endDate, timezone]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <Loader2 className="animate-spin" size={18} /> Loading your progress…
      </div>
    );
  }

  if (error || !weekly) {
    return (
      <Card className="mt-8 space-y-4 p-6">
        <p className="text-muted-foreground">{error ?? 'Progress data could not be loaded.'}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <RotateCcw size={16} /> Try again
        </button>
      </Card>
    );
  }

  const metrics = progressMetrics(weekly, workouts, weight);
  const chartDays = weekly.days.slice(-7);
  const insight = !metrics.reliable
    ? `Complete at least ${Math.max(0, weekly.minimumCompleteDays - metrics.completeDayCount)} more day${weekly.minimumCompleteDays - metrics.completeDayCount === 1 ? '' : 's'} to unlock a reliable weekly insight.`
    : metrics.proteinPercent !== null && metrics.proteinPercent < 90
        ? 'Your average protein is below target. Consider adding a protein-rich snack.'
        : 'Your nutrition and training data are trending well this week.';

  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-primary">Your progress</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          {weekly.startDate} – {weekly.endDate}
        </p>
      </section>
      <Card className="flex gap-4 border-primary/15 bg-white/75 p-5 backdrop-blur">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
          <Sparkles size={20} />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Weekly insight</p>
          <p className="mt-2 leading-7 text-muted-foreground">{insight}</p>
        </div>
      </Card>
      <Card className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">7-day energy balance</p>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-3xl font-semibold text-primary">{formatBalance(metrics.averageEnergyBalanceKcal)}</span>
          <span className="pb-1 text-sm text-muted-foreground">avg kcal/day</span>
        </div>
        {chartDays.length ? (
          <>
            <div className="mt-8 flex h-28 items-end justify-between gap-2 border-b border-border/70">
              {chartDays.map((day) => {
                const value = day.energyBalanceKcal ?? 0;
                const height = value === 0 ? 4 : Math.min(100, Math.max(8, Math.abs(value) / 4));
                return <div key={day.date} className="flex h-full flex-1 items-end"><div className="w-full rounded-t bg-primary/60" style={{ height: `${height}px` }} /></div>;
              })}
            </div>
            <div className="mt-3 flex justify-between text-xs text-muted-foreground">
              {chartDays.map((day) => <span key={day.date}>{day.date.slice(5)}</span>)}
            </div>
          </>
        ) : <p className="mt-6 text-sm text-muted-foreground">Log meals to build your energy trend.</p>}
      </Card>
      <Card className="p-5">
        <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Energy</p><Flame size={20} className="text-muted-foreground" /></div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Average intake</dt><dd className="font-semibold">{formatNumber(metrics.averageIntakeKcal)} <span className="font-normal text-muted-foreground">kcal</span></dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Complete days</dt><dd className="font-semibold">{metrics.completeDayCount} / 7</dd></div>
        </dl>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Protein average</p><p className="mt-2 text-2xl font-semibold text-primary">{formatNumber(weekly.averageProteinG, 1)}<span className="text-base font-normal text-muted-foreground"> / {formatNumber(metrics.targetProtein, 1)}g</span></p>{metrics.proteinPercent !== null && <Progress value={metrics.proteinPercent} className="mt-3" />}</Card>
        <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Current weight</p><p className="mt-6 text-2xl font-semibold text-primary">{formatNumber(metrics.currentWeightKg, 1)} <span className="text-base font-normal text-muted-foreground">kg</span></p><p className="mt-2 text-sm text-muted-foreground">Update your profile to track changes.</p></Card>
      </div>
      <Card className="p-5"><p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Workouts this week</p><div className="mt-2 flex items-center gap-2"><span className="text-2xl font-semibold text-primary">{metrics.completedWorkouts}</span><span className="text-sm text-muted-foreground">completed</span>{Array.from({ length: metrics.completedWorkouts }, (_, index) => <span key={index} className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check size={15} /></span>)}</div></Card>
    </div>
  );
}
