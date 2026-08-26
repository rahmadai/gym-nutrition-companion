'use client';
import { useMemo, useState } from 'react';
import { Camera, CirclePlus, Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { trackEvent } from '@/lib/analytics';

type Item = {
  name: string;
  estimatedPortionGrams?: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  confidence?: number;
  notes?: string;
};
type Analysis = { mealName: string; items: Item[] };
const emptyItem = (): Item => ({
  name: '',
  calories: 0,
  proteinGrams: 0,
  carbsGrams: 0,
  fatGrams: 0,
});
export function FoodClient() {
  const [state, setState] = useState<
    'idle' | 'uploading' | 'analyzing' | 'review' | 'error' | 'manual'
  >('idle');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  async function upload(file: File) {
    trackEvent('food_upload_started', { mimeType: file.type });
    setLastFile(file);
    setState('uploading');
    setError('');
    const form = new FormData();
    form.append('file', file);
    const uploaded = await fetch('/api/food/upload', { method: 'POST', body: form });
    if (!uploaded.ok) {
      setError((await uploaded.json()).error ?? 'Upload failed.');
      trackEvent('food_upload_failed');
      setState('error');
      return;
    }
    const { analysis: record } = await uploaded.json();
    setAnalysisId(record.id);
    trackEvent('food_analysis_started');
    setState('analyzing');
    const analyzed = await fetch('/api/food/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ analysisId: record.id }),
    });
    if (!analyzed.ok) {
      trackEvent('food_analysis_failed');
      setError((await analyzed.json()).error ?? 'We could not analyze this image.');
      setState('error');
      return;
    }
    setAnalysis((await analyzed.json()).analysis);
    setState('review');
  }
  async function confirm() {
    if (!analysis) return;
    const response = await fetch('/api/food/confirm', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        analysisId: analysisId ?? undefined,
        name: analysis.mealName,
        items: analysis.items,
      }),
    });
    if (response.ok) {
      trackEvent(analysisId ? 'meal_confirmed' : 'meal_manual');
      setState('idle');
      setAnalysis(null);
      setAnalysisId(null);
    } else setError('Could not save this meal.');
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
  function updateItem(index: number, patch: Partial<Item>) {
    trackEvent('food_item_edited', { fields: Object.keys(patch) });
    setAnalysis((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
          }
        : current,
    );
  }
  function startManual() {
    setAnalysisId(null);
    setAnalysis({ mealName: '', items: [emptyItem()] });
    setError('');
    setState('manual');
  }
  if ((state === 'review' || state === 'manual') && analysis)
    return (
      <Card className="space-y-5 border-primary/20 p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {state === 'manual' ? 'Manual meal' : 'Analysis complete'}
        </p>
        <input
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-2xl font-semibold text-primary"
          value={analysis.mealName}
          onChange={(event) => updateAnalysis({ mealName: event.target.value })}
          aria-label="Meal name"
        />
        <div className="space-y-2">
          {analysis.items.map((item, index) => (
            <div
              key={`${item.name}-${index}`}
              className="space-y-2 rounded-md bg-secondary/50 p-3 text-sm"
            >
              <div className="flex gap-2">
                <input
                  className="min-w-0 flex-1 rounded border bg-background px-2 py-1"
                  value={item.name}
                  onChange={(event) => updateItem(index, { name: event.target.value })}
                  aria-label={`Food item ${index + 1}`}
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    trackEvent('food_item_removed');
                    updateAnalysis({ items: analysis.items.filter((_, i) => i !== index) });
                  }}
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
                      className="mt-1 w-full rounded border bg-background px-2 py-1 text-sm text-foreground"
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
        >
          Add food
        </Button>
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <span>{Math.round(totals.calories)} kcal</span>
          <span>{totals.proteinGrams.toFixed(1)}g protein</span>
          <span>{totals.carbsGrams.toFixed(1)}g carbs</span>
          <span>{totals.fatGrams.toFixed(1)}g fat</span>
        </div>
        <p className="text-sm text-muted-foreground">
          This is an estimate based on visual analysis. Adjust portions if needed.
        </p>
        <Button className="w-full" onClick={confirm}>
          Add Meal
        </Button>
      </Card>
    );
  if (state === 'uploading' || state === 'analyzing')
    return (
      <Card className="space-y-4 p-6 text-center">
        <Loader2 className="mx-auto animate-spin text-primary" />
        <p>{state === 'uploading' ? 'Uploading your meal…' : 'Analyzing your meal…'}</p>
      </Card>
    );
  return (
    <Card className="space-y-3 p-6">
      <h2 className="text-xl font-semibold text-primary">Add meal</h2>
      <label className="block">
        <Button asChild className="w-full">
          <span>
            <Camera size={18} /> Take Photo
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
            />
          </span>
        </Button>
      </label>
      <label className="block">
        <Button asChild variant="secondary" className="w-full">
          <span>
            <Upload size={18} /> Upload Photo
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
            />
          </span>
        </Button>
      </label>
      <Button variant="secondary" className="w-full" onClick={startManual}>
        <CirclePlus size={18} /> Add Manually
      </Button>
      {(state === 'error' || error) && (
        <div className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
          {error}
          <Button variant="ghost" onClick={() => (lastFile ? upload(lastFile) : setState('idle'))}>
            Try again
          </Button>
        </div>
      )}
    </Card>
  );
}
