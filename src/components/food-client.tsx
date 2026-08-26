'use client';
import { useState } from 'react';
import { Camera, CirclePlus, Edit3, Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type Item = {
  name: string;
  estimatedPortionGrams?: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  confidence?: number;
};
type Analysis = { mealName: string; items: Item[] };
export function FoodClient() {
  const [state, setState] = useState<
    'idle' | 'uploading' | 'analyzing' | 'review' | 'error' | 'manual'
  >('idle');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  async function upload(file: File) {
    setState('uploading');
    setError('');
    const form = new FormData();
    form.append('file', file);
    const uploaded = await fetch('/api/food/upload', { method: 'POST', body: form });
    if (!uploaded.ok) {
      setError((await uploaded.json()).error ?? 'Upload failed.');
      setState('error');
      return;
    }
    const { analysis: record } = await uploaded.json();
    setState('analyzing');
    const analyzed = await fetch('/api/food/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ analysisId: record.id }),
    });
    if (!analyzed.ok) {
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
      body: JSON.stringify({ ...analysis, items: analysis.items }),
    });
    if (response.ok) setState('idle');
    else setError('Could not save this meal.');
  }
  if (state === 'review' && analysis)
    return (
      <Card className="space-y-5 border-primary/20 p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Analysis complete
        </p>
        <h2 className="text-2xl font-semibold text-primary">{analysis.mealName}</h2>
        <div className="space-y-2">
          {analysis.items.map((item, index) => (
            <div
              key={`${item.name}-${index}`}
              className="flex justify-between rounded-md bg-secondary/50 p-3 text-sm"
            >
              <span>{item.name}</span>
              <span>
                {item.estimatedPortionGrams
                  ? `~${Math.round(item.estimatedPortionGrams)} g`
                  : 'estimated'}{' '}
                <Edit3 size={14} className="ml-2 inline text-primary" />
              </span>
            </div>
          ))}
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
      <Button variant="secondary" className="w-full" onClick={() => setState('manual')}>
        <CirclePlus size={18} /> Add Manually
      </Button>
      {(state === 'error' || error) && (
        <div className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
          {error}
          <Button variant="ghost" onClick={() => setState('idle')}>
            Try again
          </Button>
        </div>
      )}
    </Card>
  );
}
