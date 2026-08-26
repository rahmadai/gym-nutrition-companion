'use client';

import { useState } from 'react';
import { Clock3, Edit3, Trash2 } from 'lucide-react';

import { trackEvent } from '@/lib/analytics';
import type { DailyMeal } from '@/lib/nutrition/client';
import {
  formatGrams,
  formatMealTime,
  formatNumber,
  mealTotals,
  mealTypeForTime,
} from '@/lib/nutrition/presentation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type EditableItem = {
  name: string;
  estimatedPortionGrams?: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
};

function editableItems(meal: DailyMeal): EditableItem[] {
  return meal.items.map((item) => ({
    name: item.name,
    estimatedPortionGrams: item.servingDescription
      ? Number.parseFloat(item.servingDescription)
      : undefined,
    calories: item.caloriesKcal,
    proteinGrams: item.proteinG,
    carbsGrams: item.carbsG,
    fatGrams: item.fatG,
  }));
}

function MealEditor({
  meal,
  timezone,
  onChanged,
  onCancel,
}: {
  meal: DailyMeal;
  timezone: string;
  onChanged: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(meal.name);
  const [items, setItems] = useState(() => editableItems(meal));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function updateItem(index: number, patch: Partial<EditableItem>) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
    );
  }

  async function save() {
    if (!name.trim() || !items.length || items.some((item) => !item.name.trim())) {
      setError('Enter a meal name and name each food item.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/food/${meal.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, items }),
      });
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(result?.error || 'Could not update this meal.');
      }
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update this meal.');
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete ${meal.name}?`)) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/food/${meal.id}`, { method: 'DELETE' });
      if (!response.ok) {
        const result = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(result?.error || 'Could not delete this meal.');
      }
      trackEvent('meal_deleted');
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete this meal.');
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 border-primary/20 bg-secondary/20 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Edit meal
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatMealTime(meal.eatenAt, timezone)} · estimates update after saving
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
      <label className="block text-sm font-semibold text-primary">
        Meal name
        <input
          className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2"
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={busy}
        />
      </label>
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={`${item.name}-${index}`} className="space-y-2 rounded-md bg-background p-3">
            <div className="flex gap-2">
              <input
                className="min-w-0 flex-1 rounded border px-2 py-2"
                value={item.name}
                aria-label={`Food item ${index + 1}`}
                onChange={(event) => updateItem(index, { name: event.target.value })}
                disabled={busy}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))
                }
                disabled={busy || items.length === 1}
              >
                Remove
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(
                [
                  ['estimatedPortionGrams', 'grams'],
                  ['calories', 'calories'],
                  ['proteinGrams', 'protein g'],
                  ['carbsGrams', 'carbs g'],
                  ['fatGrams', 'fat g'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="text-xs text-muted-foreground">
                  {label}
                  <input
                    className="mt-1 w-full rounded border px-2 py-2 text-sm text-foreground"
                    type="number"
                    min="0"
                    step="any"
                    value={item[field] ?? ''}
                    onChange={(event) =>
                      updateItem(index, {
                        [field]: event.target.value === '' ? undefined : Number(event.target.value),
                      })
                    }
                    disabled={busy}
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
        <Button type="button" variant="ghost" onClick={remove} disabled={busy}>
          <Trash2 size={17} /> Delete meal
        </Button>
        <Button type="button" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </Card>
  );
}

export function MealHistory({
  meals,
  timezone,
  onChanged,
}: {
  meals: DailyMeal[];
  timezone: string;
  onChanged: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!meals.length) {
    return (
      <Card className="border-dashed p-5">
        <p className="font-semibold text-primary">No meals logged today</p>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Add your first meal to see today’s nutrition history.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {meals.map((meal) => {
        const totals = mealTotals(meal.items);
        return editingId === meal.id ? (
          <MealEditor
            key={meal.id}
            meal={meal}
            timezone={timezone}
            onChanged={() => {
              setEditingId(null);
              onChanged();
            }}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <Card key={meal.id} className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  {mealTypeForTime(meal.eatenAt, timezone)} · Confirmed meal
                </p>
                <h3 className="mt-1 truncate text-lg font-semibold text-primary">{meal.name}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock3 size={14} aria-hidden="true" /> {formatMealTime(meal.eatenAt, timezone)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-primary">
                  {formatNumber(totals.caloriesKcal)} kcal
                </p>
                <p className="text-xs text-muted-foreground">estimated total</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-border/70 pt-3">
              {meal.items.map((item) => (
                <div
                  key={`${meal.id}-${item.name}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="min-w-0 truncate">{item.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {item.servingDescription || 'portion not specified'}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {formatGrams(totals.proteinG)} protein · {formatGrams(totals.carbsG)} carbs ·{' '}
                {formatGrams(totals.fatG)} fat
              </p>
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingId(meal.id)}>
                <Edit3 size={16} /> Edit
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
