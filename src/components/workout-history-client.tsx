'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, Clock3, Dumbbell, RotateCcw } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type HistoryRow = {
  session: {
    id: string;
    status: string;
    startedAt: string;
    completedAt: string | null;
    durationSeconds: number | null;
  };
  day: { name: string };
};
type SessionDetail = {
  exercises: Array<{
    exerciseId: string;
    exerciseType: string;
    sets: number;
    logs: Array<{
      setNumber: number;
      loadKg: number | null;
      reps: number | null;
      durationSeconds: number | null;
      distanceMeters: number | null;
      assistanceKg: number | null;
    }>;
  }>;
};

async function getJson<T>(url: string) {
  const response = await fetch(url);
  const result = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(result.error ?? 'Unable to load workout history.');
  return result;
}

function formatSet(log: SessionDetail['exercises'][number]['logs'][number], type: string) {
  if (type === 'weight_reps') return `${log.loadKg ?? '—'} kg × ${log.reps ?? '—'}`;
  if (type === 'assisted_bodyweight')
    return `${log.assistanceKg ?? '—'} kg assistance × ${log.reps ?? '—'}`;
  if (type === 'distance_duration')
    return `${log.distanceMeters ?? '—'} m · ${log.durationSeconds ?? '—'} sec`;
  if (type === 'duration') return `${log.durationSeconds ?? '—'} sec`;
  return `${log.reps ?? '—'} reps`;
}

export function WorkoutHistoryClient() {
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [details, setDetails] = useState<Record<string, SessionDetail>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setRows(await getJson<HistoryRow[]>('/api/workouts/history'));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load workout history.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function toggle(id: string) {
    if (details[id]) {
      setDetails((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      return;
    }
    try {
      const detail = await getJson<SessionDetail>(`/api/workout-sessions/${id}`);
      setDetails((current) => ({ ...current, [id]: detail }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load that workout.');
    }
  }

  if (loading)
    return <div className="py-12 text-center text-muted-foreground">Loading your history…</div>;
  if (error && rows.length === 0)
    return (
      <Card className="mt-8 space-y-4 p-6">
        <p className="text-muted-foreground">{error}</p>
        <Button onClick={() => void load()}>
          <RotateCcw size={18} /> Try again
        </Button>
      </Card>
    );
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <div className="flex items-center gap-3">
        <Link href="/workout" aria-label="Back to workout">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Training
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Workout history</h1>
        </div>
      </div>
      {rows.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          Complete your first workout and we’ll start tracking your progress.
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map(({ session, day }) => (
            <Card key={session.id} className="overflow-hidden p-0">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-4 p-5 text-left"
                onClick={() => void toggle(session.id)}
              >
                <span>
                  <span className="block text-lg font-semibold text-primary">{day.name}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {new Date(session.startedAt).toLocaleDateString()} ·{' '}
                    {session.status === 'completed' ? 'Completed' : 'In progress'}
                  </span>
                </span>
                <span className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock3 size={15} />{' '}
                    {session.durationSeconds
                      ? `${Math.round(session.durationSeconds / 60)} min`
                      : '—'}
                  </span>
                  <ChevronDown size={18} />
                </span>
              </button>
              {details[session.id] && (
                <div className="space-y-4 border-t border-border/70 px-5 pb-5 pt-4">
                  {details[session.id].exercises.map((exercise) => (
                    <div key={exercise.exerciseId}>
                      <p className="font-medium capitalize text-primary">
                        {exercise.exerciseId.replace(/^exercise-/, '').replaceAll('-', ' ')}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {exercise.logs.length
                          ? exercise.logs
                              .map((log) => formatSet(log, exercise.exerciseType))
                              .join(' · ')
                          : 'No sets logged'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Dumbbell size={16} /> Historical prescriptions and logged performance remain available even
        if your active plan changes.
      </div>
    </div>
  );
}
