import Link from 'next/link';
import { ArrowRight, CirclePlus, Dumbbell, Sparkles } from 'lucide-react';

import { MetricProgress } from '@/components/metric-progress';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { dashboardMetrics, meals } from '@/lib/dashboard';

export default function HomePage() {
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Tuesday, August 25
        </p>
        <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight text-primary sm:text-4xl">
          Good morning, Alex
        </h1>
        <p className="text-base leading-7 text-muted-foreground">
          Here’s your next step for today.
        </p>
      </section>

      <Card className="space-y-6 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">Today</h2>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
            On track
          </span>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {dashboardMetrics.map((metric) => (
            <MetricProgress key={metric.label} metric={metric} />
          ))}
        </div>
        <div className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
          Today’s estimated balance:{' '}
          <strong className="font-semibold text-primary">−310 kcal</strong>
        </div>
      </Card>

      <Card className="overflow-hidden border-primary/20 p-6">
        <div className="flex items-start gap-3">
          <Dumbbell className="mt-1 shrink-0 text-primary" size={20} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Today’s workout
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-primary">Full Body A</h2>
            <p className="mt-1 text-base text-muted-foreground">6 exercises · ~50 minutes</p>
          </div>
        </div>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/workout">
            <Dumbbell size={19} /> Start Workout
          </Link>
        </Button>
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">Food</h2>
          <span className="text-sm text-muted-foreground">1,420 kcal</span>
        </div>
        <div className="divide-y divide-border/70">
          {meals.map((meal) => (
            <div key={meal.label} className="flex min-h-14 items-center justify-between py-3">
              <span className="text-base">{meal.label}</span>
              <span className="text-sm text-muted-foreground">{meal.calories} kcal</span>
            </div>
          ))}
        </div>
        <Button asChild variant="secondary" className="mt-4 w-full">
          <Link href="/food">
            <CirclePlus size={19} /> Add Meal
          </Link>
        </Button>
      </Card>

      <Card className="p-6">
        <h2 className="text-xl font-semibold uppercase tracking-wide text-primary">This week</h2>
        <div className="mt-4 grid gap-3">
          <div className="rounded-md bg-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Average balance
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">−346 kcal</p>
          </div>
          <div className="rounded-md bg-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Workouts
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">2 / 3</p>
          </div>
          <div className="rounded-md bg-muted p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Protein target
            </p>
            <p className="mt-1 text-2xl font-semibold text-primary">5 / 7 days</p>
          </div>
        </div>
        <Link
          href="/progress"
          className="mt-5 inline-flex min-h-12 items-center gap-1 text-sm font-semibold text-primary"
        >
          View progress <ArrowRight size={16} />
        </Link>
      </Card>

      <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-white/70 p-4 text-sm leading-6 text-muted-foreground backdrop-blur">
        <Sparkles className="mt-1 shrink-0 text-primary" size={18} />
        <p>
          Keep today simple: complete your planned workout and get close to your protein target.
        </p>
      </div>
    </div>
  );
}
