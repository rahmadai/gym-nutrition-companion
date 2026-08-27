'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock3, Dumbbell, Info, RotateCcw } from 'lucide-react';

import { ExerciseIllustration } from '@/components/exercise-illustration';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type PlanExercise = {
  exercise: {
    exerciseId: string;
    name: string;
    exerciseType: string;
    coachingCues: string[];
    frames: Array<{ index: number }>;
  };
  prescription: {
    sets: number;
    restSeconds: number;
    repRange?: { min: number; max: number };
    durationSecondsRange?: { min: number; max: number };
    distanceMetersRange?: { min: number; max: number };
    effortGuidance: string;
  };
};
type PlanDay = {
  id: string;
  key: string;
  name: string;
  sequence: number;
  exercises: PlanExercise[];
};
type Plan = {
  id: string;
  days: PlanDay[];
  generatedFrom: { sessionDurationMinutes: 30 | 45 | 60 | 75 };
};
type SessionExercise = {
  id: string;
  exerciseId: string;
  exerciseType: string;
  sets: number;
  repMin: number | null;
  repMax: number | null;
  durationMinSeconds: number | null;
  durationMaxSeconds: number | null;
  distanceMinMeters: number | null;
  distanceMaxMeters: number | null;
  restSeconds: number;
  effortGuidance: string;
  logs: Array<{
    setNumber: number;
    loadKg: number | null;
    reps: number | null;
    durationSeconds: number | null;
    distanceMeters: number | null;
    assistanceKg: number | null;
  }>;
};
type Session = {
  id: string;
  workoutDayId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  durationSeconds: number | null;
  exercises: SessionExercise[];
};
type WorkoutResponse = { plan: Plan; nextWorkoutDay: PlanDay };
type PreviousHistory = {
  completedAt: string;
  sets: Array<{
    exerciseType: string;
    loadKg?: number;
    reps?: number;
    durationSeconds?: number;
    distanceMeters?: number;
    assistanceKg?: number;
  }>;
};

type Progression = {
  kind: string;
  message: string;
  nextLoadKg?: number;
  nextAssistanceKg?: number;
  targetDurationSeconds?: number;
  targetDistanceMeters?: number;
};

const sessionStorageKey = 'gym-companion-active-session';
const restStorageKey = 'gym-companion-active-rest';

type PersistedRest = { sessionId: string; exerciseSessionId: string; endAt: number };

function restoreRest(sessionId: string) {
  const raw = window.localStorage.getItem(restStorageKey);
  if (!raw) return null;
  try {
    const rest = JSON.parse(raw) as Partial<PersistedRest>;
    if (
      rest.sessionId !== sessionId ||
      typeof rest.exerciseSessionId !== 'string' ||
      typeof rest.endAt !== 'number' ||
      !Number.isFinite(rest.endAt) ||
      rest.endAt <= Date.now()
    ) {
      window.localStorage.removeItem(restStorageKey);
      return null;
    }
    return rest as PersistedRest;
  } catch {
    window.localStorage.removeItem(restStorageKey);
    return null;
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
  });
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? 'Something went wrong.');
  return payload;
}

function formatTarget(exercise: PlanExercise) {
  const type = exercise.exercise.exerciseType;
  if (type === 'duration') {
    return `${exercise.prescription.durationSecondsRange?.min ?? '—'}–${exercise.prescription.durationSecondsRange?.max ?? '—'} sec`;
  }
  if (type === 'distance_duration') {
    return `${exercise.prescription.distanceMetersRange?.min ?? '—'}–${exercise.prescription.distanceMetersRange?.max ?? '—'} m`;
  }
  if (type === 'weight_reps' || type === 'bodyweight_reps' || type === 'assisted_bodyweight') {
    return `${exercise.prescription.sets} × ${exercise.prescription.repRange?.min ?? '—'}–${exercise.prescription.repRange?.max ?? '—'}`;
  }
  return `${exercise.prescription.sets} sets`;
}

function formatSessionTarget(exercise: SessionExercise) {
  const type = exercise.exerciseType;
  if (type === 'duration')
    return `${exercise.durationMinSeconds ?? '—'}–${exercise.durationMaxSeconds ?? '—'} sec`;
  if (type === 'distance_duration')
    return `${exercise.distanceMinMeters ?? '—'}–${exercise.distanceMaxMeters ?? '—'} m`;
  if (type === 'weight_reps' || type === 'bodyweight_reps' || type === 'assisted_bodyweight')
    return `${exercise.sets} × ${exercise.repMin ?? '—'}–${exercise.repMax ?? '—'}`;
  return `${exercise.sets} sets`;
}

function inputClassName() {
  return 'h-14 w-full rounded-xl border border-border bg-background px-4 text-lg text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20';
}

export function WorkoutClient() {
  const [payload, setPayload] = useState<WorkoutResponse | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null);
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [form, setForm] = useState<Record<string, string>>({});
  const [restEndAt, setRestEndAt] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [previousHistory, setPreviousHistory] = useState<PreviousHistory | null>(null);
  const [progression, setProgression] = useState<Progression | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWorkout = async () => {
    setLoading(true);
    try {
      const next = await requestJson<WorkoutResponse>('/api/workouts');
      setPayload(next);
      setSelectedDayId(next.nextWorkoutDay.id);
      const storedSessionId = window.localStorage.getItem(sessionStorageKey);
      if (storedSessionId) {
        try {
          const resumed = await requestJson<Session>(`/api/workout-sessions/${storedSessionId}`);
          if (resumed.status === 'in_progress') {
            setSelectedDayId(resumed.workoutDayId);
            setSession(resumed);
            const firstIncomplete = resumed.exercises.findIndex(
              (exercise) => exercise.logs.length < exercise.sets,
            );
            setExerciseIndex(firstIncomplete < 0 ? resumed.exercises.length - 1 : firstIncomplete);
            const rest = restoreRest(resumed.id);
            if (rest) setRestEndAt(rest.endAt);
          } else window.localStorage.removeItem(sessionStorageKey);
        } catch {
          window.localStorage.removeItem(sessionStorageKey);
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load your workout.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadWorkout(), 0);
    return () => window.clearTimeout(initialLoad);
  }, []);

  useEffect(() => {
    if (!restEndAt) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((restEndAt - Date.now()) / 1000));
      setSecondsRemaining(remaining);
      if (remaining === 0) {
        setRestEndAt(null);
        window.localStorage.removeItem(restStorageKey);
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [restEndAt]);

  const selectedDay =
    payload?.plan.days.find((day) => day.id === selectedDayId) ?? payload?.nextWorkoutDay;
  const currentExercise = session?.exercises[exerciseIndex] ?? null;
  const currentPlanExercise = useMemo(
    () =>
      selectedDay?.exercises.find(
        (exercise) => exercise.exercise.exerciseId === currentExercise?.exerciseId,
      ),
    [currentExercise?.exerciseId, selectedDay],
  );
  const currentSetNumber = (currentExercise?.logs.length ?? 0) + 1;

  const currentExerciseId = currentExercise?.exerciseId;
  const currentSessionId = session?.id;

  useEffect(() => {
    if (!currentExerciseId) return;
    const timer = window.setTimeout(() => {
      setPreviousHistory(null);
      void requestJson<PreviousHistory[]>(
        `/api/workouts/exercises/${encodeURIComponent(currentExerciseId)}/history`,
      )
        .then((history) => setPreviousHistory(history.at(-1) ?? null))
        .catch(() => setPreviousHistory(null));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [currentExerciseId]);

  useEffect(() => {
    if (!currentSessionId || !currentExerciseId) return;
    const timer = window.setTimeout(() => {
      setProgression(null);
      void requestJson<Progression>(
        `/api/workout-sessions/${currentSessionId}/exercises/${encodeURIComponent(currentExerciseId)}/progression`,
      )
        .then(setProgression)
        .catch(() => setProgression(null));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [currentExerciseId, currentSessionId]);

  async function startWorkout() {
    if (!selectedDay) return;
    setBusy(true);
    setError(null);
    try {
      const started = await requestJson<Session>('/api/workouts/sessions', {
        method: 'POST',
        body: JSON.stringify({ workoutDayId: selectedDay.id }),
      });
      setSession(started);
      setExerciseIndex(0);
      window.localStorage.setItem(sessionStorageKey, started.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start this workout.');
    } finally {
      setBusy(false);
    }
  }

  async function completeSet() {
    if (
      !session ||
      !currentExercise ||
      !currentPlanExercise ||
      currentSetNumber > currentExercise.sets
    )
      return;
    const type = currentExercise.exerciseType;
    const body: Record<string, string | number> = {
      workoutExerciseSessionId: currentExercise.id,
      exerciseId: currentExercise.exerciseId,
      setNumber: currentSetNumber,
      exerciseType: type,
    };
    if (type === 'weight_reps') {
      body.loadKg = Number(form.loadKg);
      body.reps = Number(form.reps);
    } else if (type === 'bodyweight_reps') {
      body.reps = Number(form.reps);
      if (form.externalLoadKg) body.externalLoadKg = Number(form.externalLoadKg);
    } else if (type === 'duration') body.durationSeconds = Number(form.durationSeconds);
    else if (type === 'distance_duration') {
      body.distanceMeters = Number(form.distanceMeters);
      body.durationSeconds = Number(form.durationSeconds);
    } else if (type === 'assisted_bodyweight') {
      body.assistanceKg = Number(form.assistanceKg);
      body.reps = Number(form.reps);
    }
    const numericValues = Object.entries(body)
      .filter(([key]) => key !== 'setNumber')
      .map(([, value]) => (typeof value === 'number' ? value : null))
      .filter((value): value is number => value !== null);
    if (numericValues.some((value) => !Number.isFinite(value) || value <= 0)) {
      setError('Enter the values for this set first.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await requestJson(`/api/workout-sessions/${session.id}/sets`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const refreshed = await requestJson<Session>(`/api/workout-sessions/${session.id}`);
      setSession(refreshed);
      const endAt = Date.now() + currentExercise.restSeconds * 1000;
      setRestEndAt(endAt);
      window.localStorage.setItem(
        restStorageKey,
        JSON.stringify({ sessionId: session.id, exerciseSessionId: currentExercise.id, endAt }),
      );
      setForm({});
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This set could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  async function completeWorkout() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const completed = await requestJson<Session>(`/api/workout-sessions/${session.id}/complete`, {
        method: 'POST',
      });
      setSession(completed);
      window.localStorage.removeItem(sessionStorageKey);
      window.localStorage.removeItem(restStorageKey);
      setRestEndAt(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Finish the prescribed sets first.');
    } finally {
      setBusy(false);
    }
  }

  if (loading)
    return <div className="py-12 text-center text-muted-foreground">Building your workout…</div>;
  if (error && !payload)
    return (
      <Card className="mt-8 space-y-4 p-6">
        <h1 className="text-2xl font-semibold text-primary">Your workout is unavailable</h1>
        <p className="text-muted-foreground">{error}</p>
        <Button onClick={() => void loadWorkout()}>
          <RotateCcw size={18} /> Try again
        </Button>
      </Card>
    );
  if (!payload || !selectedDay) return null;

  if (session?.status === 'completed') {
    const completedSets = session.exercises.reduce(
      (sum, exercise) => sum + exercise.logs.length,
      0,
    );
    const totalSets = session.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
    return (
      <div className="space-y-6 py-8">
        <Card className="space-y-5 p-7 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
            <Check size={28} />
          </span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Workout complete
            </p>
            <h1 className="mt-2 text-3xl font-bold text-primary">Nice work today.</h1>
            <p className="mt-2 text-muted-foreground">
              {completedSets} / {totalSets} sets completed
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="rounded-xl bg-muted p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Exercises</p>
              <p className="mt-1 text-xl font-semibold text-primary">{session.exercises.length}</p>
            </div>
            <div className="rounded-xl bg-muted p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Duration</p>
              <p className="mt-1 text-xl font-semibold text-primary">
                {Math.round((session.durationSeconds ?? 0) / 60)} min
              </p>
            </div>
          </div>
          <Button asChild className="w-full">
            <Link href="/workout/history">
              View workout history <ArrowRight size={18} />
            </Link>
          </Button>
        </Card>
      </div>
    );
  }

  if (!session)
    return (
      <div className="space-y-6 py-4 sm:py-8">
        <section>
          <p className="eyebrow">Ready, set, steady</p>
          <h1 className="screen-title mt-1">{selectedDay.name}</h1>
          <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Dumbbell size={16} /> {selectedDay.exercises.length} exercises
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 size={16} /> About {payload.plan.generatedFrom.sessionDurationMinutes} minutes
            </span>
          </div>
        </section>
        <Card className="overflow-hidden border-primary/15 p-0">
          <div className="flex items-center justify-between bg-primary px-6 py-4 text-primary-foreground">
            <h2 className="text-lg font-bold">Today’s lineup</h2>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
              Let’s move
            </span>
          </div>
          <div className="p-6">
            <div className="mt-4 divide-y divide-border/70">
              {selectedDay.exercises.map((exercise, index) => (
                <div
                  key={exercise.exercise.exerciseId}
                  className="flex items-center justify-between gap-4 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ExerciseIllustration
                      key={exercise.exercise.exerciseId}
                      exerciseId={exercise.exercise.exerciseId}
                      exerciseName={exercise.exercise.name}
                      frames={exercise.exercise.frames}
                      compact
                      showControls={false}
                    />
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <span className="truncate font-medium">{exercise.exercise.name}</span>
                  </div>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {formatTarget(exercise)}
                  </span>
                </div>
              ))}
            </div>
            <Button
              size="lg"
              className="mt-5 w-full"
              onClick={() => void startWorkout()}
              disabled={busy}
            >
              <Dumbbell size={19} /> Start Workout
            </Button>
          </div>
        </Card>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Card className="flex gap-3 border-dashed bg-secondary/35 p-4 text-sm leading-6 text-muted-foreground">
          <Info className="mt-1 shrink-0 text-primary" size={18} />
          <p>Each completed set is saved as you go. You can close this page and resume later.</p>
        </Card>
      </div>
    );

  if (!currentExercise)
    return (
      <Card className="mt-8 p-6 text-center text-muted-foreground">
        This workout has no exercises.
      </Card>
    );

  const isLastExercise = exerciseIndex === session.exercises.length - 1;
  const allCurrentSetsComplete = currentExercise
    ? currentExercise.logs.length >= currentExercise.sets
    : false;
  return (
    <div className="space-y-5 py-4 sm:py-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {selectedDay.name}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Exercise {exerciseIndex + 1} of {session.exercises.length}
          </p>
        </div>
        <Link href="/workout" className="text-sm font-semibold text-primary">
          Exit
        </Link>
      </div>
      <Card className="overflow-hidden p-0">
        <div className="bg-muted">
          <ExerciseIllustration
            key={currentExercise.exerciseId}
            exerciseId={currentExercise.exerciseId}
            exerciseName={currentPlanExercise?.exercise.name ?? currentExercise.exerciseId}
            frames={currentPlanExercise?.exercise.frames}
          />
        </div>
        <div className="space-y-5 p-6">
          <div>
            <h1 className="text-2xl font-bold text-primary">
              {currentPlanExercise?.exercise.name ?? currentExercise.exerciseId}
            </h1>
            <p className="mt-2 text-lg font-semibold text-primary">
              {formatSessionTarget(currentExercise)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Rest {currentExercise.restSeconds} sec · {currentExercise.effortGuidance}
            </p>
            {progression && (
              <div className="mt-4 rounded-xl border border-primary/20 bg-secondary p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Next time
                </p>
                <p className="mt-1 text-sm font-semibold text-primary">{progression.message}</p>
                {progression.nextLoadKg != null && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try {progression.nextLoadKg} kg.
                  </p>
                )}
                {progression.nextAssistanceKg != null && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try {progression.nextAssistanceKg} kg assistance.
                  </p>
                )}
              </div>
            )}
            {previousHistory && (
              <div className="mt-4 rounded-xl bg-muted p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Last time
                </p>
                <p className="mt-1 text-sm font-semibold text-primary">
                  {previousHistory.sets
                    .map((set) => {
                      if (set.exerciseType === 'weight_reps')
                        return `${set.loadKg ?? '—'} kg · ${set.reps ?? '—'}`;
                      if (set.exerciseType === 'assisted_bodyweight')
                        return `${set.assistanceKg ?? '—'} kg assistance · ${set.reps ?? '—'}`;
                      if (set.exerciseType === 'distance_duration')
                        return `${set.distanceMeters ?? '—'} m · ${set.durationSeconds ?? '—'} sec`;
                      if (set.exerciseType === 'duration')
                        return `${set.durationSeconds ?? '—'} sec`;
                      return `${set.reps ?? '—'} reps`;
                    })
                    .join(' / ')}
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
            onClick={() => setShowInstructions((open) => !open)}
          >
            {showInstructions ? 'Hide instructions' : 'View instructions'}
          </button>
          {showInstructions && (
            <div className="rounded-xl bg-muted p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Coaching cues
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6">
                {(currentPlanExercise?.exercise.coachingCues ?? []).map((cue) => (
                  <li key={cue}>{cue}</li>
                ))}
              </ul>
            </div>
          )}
          {restEndAt && (
            <div className="rounded-xl border border-primary/20 bg-secondary p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Resting
              </p>
              <p className="mt-1 text-4xl font-bold tabular-nums text-primary">
                {String(Math.floor(secondsRemaining / 60)).padStart(2, '0')}:
                {String(secondsRemaining % 60).padStart(2, '0')}
              </p>
              <Button
                variant="secondary"
                className="mt-3"
                onClick={() => {
                  setRestEndAt(null);
                  window.localStorage.removeItem(restStorageKey);
                }}
              >
                Skip Rest
              </Button>
            </div>
          )}
          {!allCurrentSetsComplete && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-primary">Set {currentSetNumber}</p>
              {currentExercise.exerciseType === 'weight_reps' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className={inputClassName()}
                    inputMode="decimal"
                    placeholder="Load (kg)"
                    value={form.loadKg ?? ''}
                    onChange={(event) => setForm({ ...form, loadKg: event.target.value })}
                  />
                  <input
                    className={inputClassName()}
                    inputMode="numeric"
                    placeholder="Reps"
                    value={form.reps ?? ''}
                    onChange={(event) => setForm({ ...form, reps: event.target.value })}
                  />
                </div>
              )}
              {currentExercise.exerciseType === 'bodyweight_reps' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className={inputClassName()}
                    inputMode="numeric"
                    placeholder="Reps"
                    value={form.reps ?? ''}
                    onChange={(event) => setForm({ ...form, reps: event.target.value })}
                  />
                  <input
                    className={inputClassName()}
                    inputMode="decimal"
                    placeholder="External load (kg)"
                    value={form.externalLoadKg ?? ''}
                    onChange={(event) => setForm({ ...form, externalLoadKg: event.target.value })}
                  />
                </div>
              )}
              {currentExercise.exerciseType === 'duration' && (
                <input
                  className={inputClassName()}
                  inputMode="numeric"
                  placeholder="Duration (seconds)"
                  value={form.durationSeconds ?? ''}
                  onChange={(event) => setForm({ ...form, durationSeconds: event.target.value })}
                />
              )}
              {currentExercise.exerciseType === 'distance_duration' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className={inputClassName()}
                    inputMode="decimal"
                    placeholder="Distance (m)"
                    value={form.distanceMeters ?? ''}
                    onChange={(event) => setForm({ ...form, distanceMeters: event.target.value })}
                  />
                  <input
                    className={inputClassName()}
                    inputMode="numeric"
                    placeholder="Duration (seconds)"
                    value={form.durationSeconds ?? ''}
                    onChange={(event) => setForm({ ...form, durationSeconds: event.target.value })}
                  />
                </div>
              )}
              {currentExercise.exerciseType === 'assisted_bodyweight' && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className={inputClassName()}
                    inputMode="decimal"
                    placeholder="Assistance (kg)"
                    value={form.assistanceKg ?? ''}
                    onChange={(event) => setForm({ ...form, assistanceKg: event.target.value })}
                  />
                  <input
                    className={inputClassName()}
                    inputMode="numeric"
                    placeholder="Reps"
                    value={form.reps ?? ''}
                    onChange={(event) => setForm({ ...form, reps: event.target.value })}
                  />
                </div>
              )}
              <Button
                size="lg"
                className="h-16 w-full text-lg"
                onClick={() => void completeSet()}
                disabled={busy || Boolean(restEndAt)}
              >
                <Check size={21} /> Complete Set
              </Button>
            </div>
          )}
          {allCurrentSetsComplete && (
            <div className="rounded-xl bg-secondary p-4 text-center text-sm font-semibold text-primary">
              All sets complete. Move to the next exercise.
            </div>
          )}
          <div className="flex gap-3">
            {exerciseIndex > 0 && (
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setExerciseIndex((index) => index - 1)}
              >
                <ArrowLeft size={18} /> Previous
              </Button>
            )}
            {!isLastExercise && (
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setExerciseIndex((index) => index + 1)}
                disabled={!allCurrentSetsComplete}
              >
                Next <ArrowRight size={18} />
              </Button>
            )}
            {isLastExercise && (
              <Button
                className="flex-1"
                onClick={() => void completeWorkout()}
                disabled={busy || !allCurrentSetsComplete}
              >
                Complete Workout
              </Button>
            )}
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
