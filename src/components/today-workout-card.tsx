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
    <Card className="relative overflow-hidden border-primary/10 bg-primary p-6 text-primary-foreground shadow-ambient">
      <span className="absolute -right-6 -top-8 h-24 w-24 rotate-12 rounded-[28px] bg-accent/90" />
      <div className="flex items-start gap-3">
        <span className="bg-white/12 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <Dumbbell size={20} />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground/65">
            Today’s workout
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-primary-foreground">
            {day.name}
          </h2>
          <p className="mt-1 text-sm text-primary-foreground/70">
            {day.exercises.length} exercises · about {duration ?? 45} minutes
          </p>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2 text-sm text-primary-foreground/70">
        <Clock3 size={16} /> Ready when you are
      </div>
      <Button
        asChild
        size="lg"
        className="mt-5 w-full bg-accent text-accent-foreground hover:bg-accent/90"
      >
        <Link href="/workout">
          <Dumbbell size={19} /> Start Workout <ArrowRight size={18} />
        </Link>
      </Button>
    </Card>
  );
}
