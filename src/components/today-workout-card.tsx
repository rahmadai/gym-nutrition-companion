'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Clock3, Dumbbell } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type WorkoutDay = { name: string; exercises: Array<unknown> };
type WorkoutResponse = {
  nextWorkoutDay: WorkoutDay;
  plan: { generatedFrom: { sessionDurationMinutes: 30 | 45 | 60 | 75 } };
};

export function TodayWorkoutCard() {
  const [day, setDay] = useState<WorkoutDay | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetch('/api/workouts')
        .then((response) => (response.ok ? (response.json() as Promise<WorkoutResponse>) : null))
        .then((result) => {
          if (result) {
            setDay(result.nextWorkoutDay);
            setDuration(result.plan.generatedFrom.sessionDurationMinutes);
          }
        })
        .catch(() => undefined);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  if (!day)
    return (
      <Card className="border-primary/20 p-6">
        <div className="h-5 w-36 animate-pulse rounded bg-muted" />
        <div className="mt-4 h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-4 h-12 animate-pulse rounded bg-muted" />
      </Card>
    );
  return (
    <Card className="overflow-hidden border-primary/20 p-6">
      <div className="flex items-start gap-3">
        <Dumbbell className="mt-1 shrink-0 text-primary" size={20} />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Today’s workout
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-primary">{day.name}</h2>
          <p className="mt-1 text-base text-muted-foreground">
            {day.exercises.length} exercises · about {duration ?? 45} minutes
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Clock3 size={16} /> Plan saved to your account
      </div>
      <Button asChild size="lg" className="mt-6 w-full">
        <Link href="/workout">
          <Dumbbell size={19} /> Start Workout <ArrowRight size={18} />
        </Link>
      </Button>
    </Card>
  );
}
