import { FoodClient } from '@/components/food-client';
import Link from 'next/link';
import { Camera, CirclePlus, Edit3, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const components = [
  ['White rice', '~200g'],
  ['Fried chicken', '~120g'],
  ['Tempeh', '~60g'],
  ['Sambal', '~25g'],
];

export default function FoodPage() {
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Today
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-primary">Food</h1>
        <p className="mt-2 text-base leading-7 text-muted-foreground">
          Add a meal quickly, then adjust the estimate before it counts.
        </p>
      </section>

      <Card className="overflow-hidden border-primary/20">
        <div className="flex h-44 items-center justify-center bg-secondary text-primary">
          <Camera size={34} strokeWidth={1.5} />
          <span className="ml-3 font-semibold">Meal photo preview</span>
        </div>
        <div className="space-y-5 border-l-4 border-primary p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Analysis complete
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-primary">Chicken rice</h2>
            </div>
            <Sparkles className="text-primary" size={24} />
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              ['Calories', '720'],
              ['Protein', '42g'],
              ['Carbs', '75g'],
              ['Fat', '28g'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md border border-border/70 bg-background p-3">
                <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
                <p className="mt-1 font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Estimated components
            </p>
            <div className="mt-3 space-y-2">
              {components.map(([name, portion]) => (
                <div
                  key={name}
                  className="flex min-h-12 items-center justify-between rounded-md bg-background px-3"
                >
                  <span className="flex items-center gap-3 text-sm">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    {name}
                  </span>
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    {portion}
                    <Edit3 size={14} className="text-primary" />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-md border border-primary/20 bg-secondary/50 p-3 text-sm leading-6 text-muted-foreground">
            This is an AI estimate based on visual analysis. Adjust portions if needed for higher
            accuracy.
          </div>
        </div>
      </Card>
      <FoodClient />
      <Button className="w-full">
        <CirclePlus size={19} /> Add Meal
      </Button>
      <Button variant="secondary" className="w-full">
        <Edit3 size={17} /> Edit Details
      </Button>
    </div>
  );
}
