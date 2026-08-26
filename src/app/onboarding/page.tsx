import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const experienceLevels = [
  ['New to gym', 'Less than 6 months'],
  ['Beginner', '6–12 months'],
  ['Intermediate', '1+ year'],
];

export default function OnboardingPage() {
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Step 1 of 3
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-primary">
          Let’s make this fit you
        </h1>
        <p className="mt-2 text-base leading-7 text-muted-foreground">
          A few basics help us keep your plan realistic and easy to follow.
        </p>
      </section>
      <Card className="space-y-5 p-6">
        <div>
          <label htmlFor="age" className="text-sm font-semibold">
            Age
          </label>
          <input
            id="age"
            type="number"
            placeholder="Your age"
            className="mt-2 min-h-12 w-full rounded-md bg-muted px-4 outline-none ring-primary focus:ring-2"
          />
        </div>
        <div>
          <label htmlFor="weight" className="text-sm font-semibold">
            Current weight
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="weight"
              type="number"
              placeholder="e.g. 73"
              className="min-h-12 w-full rounded-md bg-muted px-4 outline-none ring-primary focus:ring-2"
            />
            <span className="flex min-h-12 items-center rounded-md bg-muted px-4 text-sm text-muted-foreground">
              kg
            </span>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">Training experience</p>
          <div className="mt-3 space-y-2">
            {experienceLevels.map(([title, subtitle], index) => (
              <button
                key={title}
                className="flex min-h-16 w-full items-center gap-3 rounded-md border border-border/70 bg-card px-4 text-left hover:border-primary"
              >
                <span
                  className={
                    index === 0
                      ? 'flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground'
                      : 'flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-primary'
                  }
                >
                  {index === 0 && <Check size={16} />}
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{subtitle}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </Card>
      <Button asChild size="lg" className="w-full">
        <Link href="/">
          <span>Continue</span>
          <ArrowRight size={19} />
        </Link>
      </Button>
    </div>
  );
}
