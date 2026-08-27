import { Dumbbell, ShieldCheck, Sparkles } from 'lucide-react';

import { SignInWithGoogleButton } from '@/components/auth-controls';
import { Card } from '@/components/ui/card';

export function SignInLanding() {
  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center py-10 sm:py-16">
      <Card className="w-full space-y-8 border-primary/10 bg-white/80 p-7 shadow-sm backdrop-blur sm:p-10">
        <div className="space-y-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Dumbbell size={28} />
          </span>
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Gym Companion
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-primary sm:text-5xl">
              Train with a plan that fits your life.
            </h1>
            <p className="text-lg leading-8 text-muted-foreground">
              Sign in to build your personal training and nutrition companion. We&apos;ll guide you
              through a short setup before showing your dashboard.
            </p>
          </div>
        </div>
        <SignInWithGoogleButton />
        <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
          <div className="flex gap-2 rounded-lg bg-muted/60 p-3">
            <Sparkles className="shrink-0 text-primary" size={18} />
            Personalized targets and workouts
          </div>
          <div className="flex gap-2 rounded-lg bg-muted/60 p-3">
            <ShieldCheck className="shrink-0 text-primary" size={18} />
            Your account keeps progress available
          </div>
        </div>
      </Card>
    </div>
  );
}
