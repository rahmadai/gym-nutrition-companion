import { Check, Flame, Sparkles } from 'lucide-react';
import { useEffect } from 'react';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { trackEvent } from '@/lib/analytics';

export default function ProgressPage() {
  useEffect(() => {
    trackEvent('nutrition_screen_viewed');
  }, []);
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section>
        <h1 className="text-3xl font-bold tracking-tight text-primary">You’re on track</h1>
        <p className="mt-2 text-lg text-muted-foreground">Your weekly progress review</p>
      </section>
      <Card className="flex gap-4 border-primary/15 bg-white/75 p-5 backdrop-blur">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
          <Sparkles size={20} />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
            Weekly insight
          </p>
          <p className="mt-2 leading-7 text-muted-foreground">
            You’re progressing toward your fat-loss goal. Training consistency is excellent. Your
            protein intake is slightly below target, so focus on adding 10–15g per day next week.
          </p>
        </div>
      </Card>
      <Card className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          7-day energy balance
        </p>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-3xl font-semibold text-primary">−330</span>
          <span className="pb-1 text-sm text-muted-foreground">avg kcal/day</span>
        </div>
        <div className="mt-8 flex h-28 items-end justify-between gap-2 border-b border-border/70">
          {[-220, -340, -180, -280, -300, -240, -410].map((value, index) => (
            <div key={index} className="flex h-full flex-1 items-end">
              <div
                className={
                  index === 5 ? 'w-full rounded-t bg-primary' : 'w-full rounded-t bg-primary/25'
                }
                style={{ height: `${Math.abs(value) / 4}px` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between text-xs text-muted-foreground">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
      </Card>
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Energy
          </p>
          <Flame size={20} className="text-muted-foreground" />
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Intake</dt>
            <dd className="font-semibold">
              1,960 <span className="font-normal text-muted-foreground">kcal</span>
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Expenditure</dt>
            <dd className="font-semibold">
              2,290 <span className="font-normal text-muted-foreground">kcal</span>
            </dd>
          </div>
        </dl>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Protein
          </p>
          <p className="mt-2 text-2xl font-semibold text-primary">
            127<span className="text-base font-normal text-muted-foreground"> / 135g</span>
          </p>
          <Progress value={94} className="mt-3" />
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Weight
          </p>
          <p className="mt-6 text-2xl font-semibold text-primary">
            73.0 <span className="text-muted-foreground">→</span> 72.7 kg
          </p>
        </Card>
      </div>
      <Card className="p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Workouts
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-2xl font-semibold text-primary">3/3</span>
          {[1, 2, 3].map((item) => (
            <span
              key={item}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              <Check size={15} />
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
