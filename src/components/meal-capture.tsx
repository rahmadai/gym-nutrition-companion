'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { Camera, CirclePlus, Edit3, Loader2, Upload } from 'lucide-react';

import { trackEvent } from '@/lib/analytics';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export type MealDraftItem = {
  name: string;
  estimatedPortionGrams?: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  confidence?: number;
  notes?: string;
};

type Analysis = { mealName: string; items: MealDraftItem[] };
type CaptureState = 'idle' | 'uploading' | 'analyzing' | 'review' | 'saving' | 'manual';

const emptyItem = (): MealDraftItem => ({
  name: '',
  calories: 0,
  proteinGrams: 0,
  carbsGrams: 0,
  fatGrams: 0,
});

export function MealCapture({
  compact = false,
  onSaved,
}: {
  compact?: boolean;
  onSaved: () => void;
}) {
  const [state, setState] = useState<CaptureState>('idle');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  async function upload(file: File) {
    let analysisStarted = false;
    trackEvent('food_upload_started', { mimeType: file.type });
    setLastFile(file);
    setState('uploading');
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const uploaded = await fetch('/api/food/upload', { method: 'POST', body: form });
      if (!uploaded.ok) throw new Error(((await uploaded.json()) as { error?: string }).error);
      const { analysis: record } = (await uploaded.json()) as { analysis: { id: string } };
      setAnalysisId(record.id);
      trackEvent('food_analysis_started');
      analysisStarted = true;
      setState('analyzing');
      const analyzed = await fetch('/api/food/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ analysisId: record.id }),
      });
      if (!analyzed.ok) throw new Error(((await analyzed.json()) as { error?: string }).error);
      const result = (await analyzed.json()) as { analysis: Analysis };
      setAnalysis(result.analysis);
      setState('review');
    } catch (reason) {
      trackEvent(analysisStarted ? 'food_analysis_failed' : 'food_upload_failed');
      setError(
        reason instanceof Error && reason.message
          ? reason.message
          : 'We could not analyze this image.',
      );
      setState('idle');
    }
  }

  async function confirm() {
    if (!analysis || !analysis.mealName.trim() || !analysis.items.length) {
      setError('Enter a meal name and at least one food item.');
      return;
    }
    if (analysis.items.some((item) => !item.name.trim())) {
      setError('Name each food item before adding the meal.');
      return;
    }
    setState('saving');
    setError('');
    try {
      const response = await fetch('/api/food/confirm', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          analysisId: analysisId ?? undefined,
          name: analysis.mealName,
          items: analysis.items,
        }),
      });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error);
      trackEvent(analysisId ? 'meal_confirmed' : 'meal_manual');
      setState('idle');
      setAnalysis(null);
      setAnalysisId(null);
      setLastFile(null);
      onSaved();
    } catch (reason) {
      setError(
        reason instanceof Error && reason.message ? reason.message : 'Could not save this meal.',
      );
      setState('review');
    }
  }

  const totals = useMemo(
    () =>
      (analysis?.items ?? []).reduce(
        (total, item) => ({
          calories: total.calories + item.calories,
          proteinGrams: total.proteinGrams + item.proteinGrams,
          carbsGrams: total.carbsGrams + item.carbsGrams,
          fatGrams: total.fatGrams + item.fatGrams,
        }),
        { calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 },
      ),
    [analysis],
  );

  function updateAnalysis(patch: Partial<Analysis>) {
    setAnalysis((current) => (current ? { ...current, ...patch } : current));
  }

  function updateItem(index: number, patch: Partial<MealDraftItem>) {
    trackEvent('food_item_edited', { fields: Object.keys(patch) });
    setAnalysis((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item, itemIndex) =>
              itemIndex === index ? { ...item, ...patch } : item,
            ),
          }
        : current,
    );
  }

  function startManual() {
    setAnalysisId(null);
    setLastFile(null);
    setAnalysis({ mealName: '', items: [emptyItem()] });
    setError('');
    setState('manual');
  }

  if ((state === 'review' || state === 'manual' || state === 'saving') && analysis) {
    return (
      <Card className="space-y-5 border-primary/20 p-5 sm:p-6">
        {lastFile && <MealPhotoPreview file={lastFile} />}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {state === 'manual' ? 'Manual meal' : 'Estimated meal'}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the estimate before it counts toward today.
            </p>
          </div>
          <Edit3 className="shrink-0 text-primary" size={20} aria-hidden="true" />
        </div>
        <label className="block text-sm font-semibold text-primary">
          Meal name
          <input
            className="mt-2 w-full rounded-md border border-border bg-background px-3 py-3 text-xl font-semibold text-primary"
            value={analysis.mealName}
            onChange={(event) => updateAnalysis({ mealName: event.target.value })}
            aria-label="Meal name"
            disabled={state === 'saving'}
          />
        </label>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Estimated components
          </p>
          {analysis.items.map((item, index) => (
            <div
              key={`${item.name}-${index}`}
              className="space-y-3 rounded-md bg-secondary/50 p-3 text-sm"
            >
              <div className="flex items-center gap-2">
                <input
                  className="min-w-0 flex-1 rounded border bg-background px-2 py-2"
                  value={item.name}
                  onChange={(event) => updateItem(index, { name: event.target.value })}
                  aria-label={`Food item ${index + 1}`}
                  disabled={state === 'saving'}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    trackEvent('food_item_removed');
                    updateAnalysis({
                      items: analysis.items.filter((_, itemIndex) => itemIndex !== index),
                    });
                  }}
                  disabled={state === 'saving'}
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
                      className="mt-1 w-full rounded border bg-background px-2 py-2 text-sm text-foreground"
                      type="number"
                      min="0"
                      step="any"
                      value={item[field] ?? ''}
                      onChange={(event) =>
                        updateItem(index, {
                          [field]:
                            event.target.value === '' ? undefined : Number(event.target.value),
                        })
                      }
                      disabled={state === 'saving'}
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            trackEvent('food_item_added');
            updateAnalysis({ items: [...analysis.items, emptyItem()] });
          }}
          disabled={state === 'saving'}
        >
          <CirclePlus size={18} /> Add food
        </Button>
        <div className="grid grid-cols-2 gap-2 rounded-md bg-muted p-3 text-center text-xs sm:grid-cols-4">
          <span>{Math.round(totals.calories)} kcal</span>
          <span>{totals.proteinGrams.toFixed(1)}g protein</span>
          <span>{totals.carbsGrams.toFixed(1)}g carbs</span>
          <span>{totals.fatGrams.toFixed(1)}g fat</span>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          This is an estimate based on visual analysis. Adjust portions if needed for higher
          accuracy.
        </p>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button className="w-full" onClick={confirm} disabled={state === 'saving'}>
          {state === 'saving' && <Loader2 className="animate-spin" size={18} />}
          {state === 'saving' ? 'Saving meal…' : 'Add Meal'}
        </Button>
      </Card>
    );
  }

  if (state === 'uploading' || state === 'analyzing') {
    return (
      <Card className="space-y-4 p-5 text-center">
        <Loader2 className="mx-auto animate-spin text-primary" aria-hidden="true" />
        <p>{state === 'uploading' ? 'Uploading your meal…' : 'Analyzing your meal…'}</p>
        <p className="text-sm text-muted-foreground">
          Your estimate will be reviewable before saving.
        </p>
      </Card>
    );
  }

  const actionClass = compact ? 'min-h-11 flex-1' : 'w-full';
  return (
    <Card
      className={compact ? 'space-y-3 border-0 bg-transparent p-0 shadow-none' : 'space-y-4 p-5'}
    >
      {!compact && (
        <div>
          <h2 className="text-xl font-semibold text-primary">Add meal</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Photo or manual entry, whichever is faster.
          </p>
        </div>
      )}
      <div className={compact ? 'grid gap-2 sm:grid-cols-3' : 'space-y-2'}>
        <Button asChild className={actionClass}>
          <label>
            <Camera size={18} /> Take Photo
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(event) => event.target.files?.[0] && void upload(event.target.files[0])}
            />
          </label>
        </Button>
        <Button asChild variant="secondary" className={actionClass}>
          <label>
            <Upload size={18} /> Upload Photo
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => event.target.files?.[0] && void upload(event.target.files[0])}
            />
          </label>
        </Button>
        <Button variant="secondary" className={actionClass} onClick={startManual}>
          <CirclePlus size={18} /> Add Manually
        </Button>
      </div>
      {error && (
        <div className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
          <p>{error}</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (lastFile ? void upload(lastFile) : setError(''))}
          >
            Try again
          </Button>
        </div>
      )}
    </Card>
  );
}

function MealPhotoPreview({ file }: { file: File }) {
  const source = useMemo(() => URL.createObjectURL(file), [file]);

  useEffect(() => () => URL.revokeObjectURL(source), [source]);

  return (
    <div className="relative h-44 overflow-hidden rounded-lg border border-border/70 bg-muted">
      <Image
        src={source}
        alt="Uploaded meal"
        fill
        sizes="(max-width: 640px) 100vw, 560px"
        className="object-cover"
        unoptimized
      />
    </div>
  );
}
