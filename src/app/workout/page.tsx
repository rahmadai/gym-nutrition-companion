import Link from 'next/link';
import { Clock3, Dumbbell, Info } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const exercises = [
  ['Leg Press', '3 × 8–12'],
  ['Dumbbell Bench Press', '3 × 8–12'],
  ['Lat Pulldown', '3 × 8–12'],
  ['Romanian Deadlift', '3 × 8–12'],
  ['Seated Cable Row', '3 × 8–12'],
  ['Plank', '3 × 30–45 sec'],
];

export default function WorkoutPage() {
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Tuesday’s plan
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-primary">Full Body A</h1>
        <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Dumbbell size={16} /> 6 exercises
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 size={16} /> ~50 minutes
          </span>
        </div>
      </section>

      <Card className="p-6">
        <h2 className="text-xl font-semibold text-primary">Your workout</h2>
        <div className="mt-4 divide-y divide-border/70">
          {exercises.map(([name, prescription], index) => (
            <div key={name} className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="font-medium">{name}</span>
              </div>
              <span className="shrink-0 text-sm text-muted-foreground">{prescription}</span>
            </div>
          ))}
        </div>
        <Button asChild size="lg" className="mt-5 w-full">
          <Link href="/workout">
            <Dumbbell size={19} /> Start Workout
          </Link>
        </Button>
      </Card>

      <div className="flex gap-3 rounded-lg border border-primary/20 bg-white/70 p-4 text-sm leading-6 text-muted-foreground">
        <Info className="mt-1 shrink-0 text-primary" size={18} />
        <p>Use a weight that lets you finish each set with about two good repetitions left.</p>
      </div>
    </div>
  );
}
