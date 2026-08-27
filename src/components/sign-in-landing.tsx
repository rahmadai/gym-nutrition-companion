import { ArrowRight, Camera, Dumbbell, ShieldCheck, Utensils } from 'lucide-react';

import { SignInWithGoogleButton } from '@/components/auth-controls';
import { Card } from '@/components/ui/card';

export function SignInLanding() {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center py-6 sm:py-14">
      <Card className="relative w-full overflow-hidden border-primary/10 bg-card p-0 shadow-ambient">
        <div className="absolute right-[-38px] top-[-34px] h-28 w-28 rotate-12 rounded-[32px] bg-accent/35" />
        <div className="space-y-7 p-7 pb-6 sm:p-10">
          <span className="flex h-14 w-14 -rotate-3 items-center justify-center rounded-[18px] bg-primary text-primary-foreground">
            <Dumbbell size={27} />
          </span>
          <div className="space-y-2">
            <p className="eyebrow">Training, food, and progress</p>
            <h1 className="text-balance text-[2.6rem] font-bold leading-[1.04] tracking-[-0.05em] text-primary sm:text-5xl">
              Feel good about showing up.
            </h1>
            <p className="max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
              A practical plan for the gym and the kitchen, shaped around your real week—not an
              imaginary perfect one.
            </p>
          </div>
          <SignInWithGoogleButton />
          <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            A quick setup, then you’re in <ArrowRight size={14} />
          </p>
        </div>
        <div className="grid grid-cols-3 border-t border-primary/10 bg-secondary/65 text-center text-xs font-semibold text-primary">
          <div className="flex flex-col items-center gap-2 border-r border-primary/10 p-4">
            <Dumbbell size={18} /> Workouts
          </div>
          <div className="flex flex-col items-center gap-2 border-r border-primary/10 p-4">
            <Utensils size={18} /> Food
          </div>
          <div className="flex flex-col items-center gap-2 p-4">
            <Camera size={18} /> Easy logs
          </div>
        </div>
        <p className="flex items-center justify-center gap-2 px-6 py-4 text-xs text-muted-foreground">
          <ShieldCheck size={14} /> Sign in to keep your progress with you.
        </p>
      </Card>
    </div>
  );
}
