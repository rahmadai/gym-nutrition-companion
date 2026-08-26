import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import {
  bodyScans,
  fitnessGoals,
  profiles,
  workoutDays,
  workoutExerciseSessions,
  workoutExercises,
  workoutPlans,
  workoutSessions,
  workoutSetLogs,
} from '../../db';
import { getExercise } from '../exercise-library';
import {
  generateWorkoutPlan,
  normalizeFitnessProfile,
  recommendProgression,
  type ExerciseHistory,
  type ExerciseHistoryById,
  type FitnessProfile,
  type LoggedSet,
  type PlannedWorkoutDay,
  type WorkoutPlan,
} from '../workout-engine';

import { db } from '../../db';

function requireDatabase() {
  if (!db) throw new WorkoutValidationError('Database is not configured');
  return db;
}

export const workoutPlanVersion = '1' as const;
export const workoutSessionStatuses = ['in_progress', 'completed'] as const;

export function getNextWorkoutSetNumber(completedSetNumbers: readonly number[]) {
  return completedSetNumbers.reduce((highest, setNumber) => Math.max(highest, setNumber), 0) + 1;
}

const positiveNumber = z.number().finite().nonnegative();
const positiveInteger = z.number().int().positive();

export const workoutSetInputSchema = z.discriminatedUnion('exerciseType', [
  z
    .object({
      workoutExerciseSessionId: z.string().uuid(),
      exerciseId: z.string().trim().min(1).max(160),
      setNumber: positiveInteger,
      exerciseType: z.literal('weight_reps'),
      loadKg: positiveNumber,
      reps: positiveInteger,
    })
    .strict(),
  z
    .object({
      workoutExerciseSessionId: z.string().uuid(),
      exerciseId: z.string().trim().min(1).max(160),
      setNumber: positiveInteger,
      exerciseType: z.literal('bodyweight_reps'),
      reps: positiveInteger,
      externalLoadKg: positiveNumber.optional(),
    })
    .strict(),
  z
    .object({
      workoutExerciseSessionId: z.string().uuid(),
      exerciseId: z.string().trim().min(1).max(160),
      setNumber: positiveInteger,
      exerciseType: z.literal('duration'),
      durationSeconds: positiveInteger,
    })
    .strict(),
  z
    .object({
      workoutExerciseSessionId: z.string().uuid(),
      exerciseId: z.string().trim().min(1).max(160),
      setNumber: positiveInteger,
      exerciseType: z.literal('distance_duration'),
      distanceMeters: positiveNumber,
      durationSeconds: positiveInteger,
    })
    .strict(),
  z
    .object({
      workoutExerciseSessionId: z.string().uuid(),
      exerciseId: z.string().trim().min(1).max(160),
      setNumber: positiveInteger,
      exerciseType: z.literal('assisted_bodyweight'),
      assistanceKg: positiveNumber,
      reps: positiveInteger,
    })
    .strict(),
]);

export type WorkoutSetInput = z.infer<typeof workoutSetInputSchema>;

export class WorkoutValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkoutValidationError';
  }
}

export type PersistedWorkoutPlan = WorkoutPlan & {
  id: string;
  status: string;
  startsAt: Date;
  days: Array<PlannedWorkoutDay & { id: string }>;
};

export type WorkoutSessionDetail = {
  id: string;
  workoutDayId: string;
  status: string;
  startedAt: Date;
  completedAt: Date | null;
  durationSeconds: number | null;
  exercises: Array<{
    id: string;
    workoutExerciseId: string;
    exerciseId: string;
    sequence: number;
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
      id: string;
      setNumber: number;
      exerciseType: string;
      loadKg: number | null;
      reps: number | null;
      externalLoadKg: number | null;
      durationSeconds: number | null;
      distanceMeters: number | null;
      assistanceKg: number | null;
      completedAt: Date;
    }>;
  }>;
};

function canonicalProfileFromRows(
  profile: typeof profiles.$inferSelect,
  goal: typeof fitnessGoals.$inferSelect,
  confirmedData: unknown,
) {
  const scan =
    confirmedData && typeof confirmedData === 'object'
      ? (confirmedData as {
          core?: {
            bodyFatPercentage?: number | null;
            skeletalMuscleMassKg?: number | null;
            bodyFatMassKg?: number | null;
          };
          contextual?: { bmrKcal?: number | null };
          segmentalLean?: FitnessProfile['bodyComposition'] extends { segmentalLean?: infer T }
            ? T
            : never;
        })
      : undefined;
  return normalizeFitnessProfile({
    profile: {
      age: profile.age,
      sex: profile.sex,
      heightCm: profile.heightCm,
      currentWeightKg: profile.currentWeightKg,
      experienceLevel: profile.experienceLevel,
      activityLevel: profile.activityLevel,
      equipmentContext: profile.equipmentContext,
      limitationsText: profile.limitationsText,
    },
    goal: {
      goalType: goal.goalType,
      trainingDaysPerWeek: goal.trainingDaysPerWeek,
      sessionDurationMinutes: goal.sessionDurationMinutes,
    },
    bodyComposition: scan
      ? { core: scan.core, contextual: scan.contextual, segmentalLean: scan.segmentalLean }
      : undefined,
  });
}

async function loadProfileForUser(userId: string) {
  const database = requireDatabase();
  const [profile] = await database.select().from(profiles).where(eq(profiles.userId, userId));
  const [goal] = await database
    .select()
    .from(fitnessGoals)
    .where(and(eq(fitnessGoals.userId, userId), eq(fitnessGoals.status, 'active')))
    .orderBy(desc(fitnessGoals.createdAt))
    .limit(1);
  const [scan] = await database
    .select({ confirmedData: bodyScans.confirmedData })
    .from(bodyScans)
    .where(and(eq(bodyScans.userId, userId), eq(bodyScans.status, 'confirmed')))
    .orderBy(desc(bodyScans.updatedAt))
    .limit(1);
  if (!profile || !goal)
    throw new WorkoutValidationError('Complete your profile and training preferences first.');
  return { profile, goal, canonical: canonicalProfileFromRows(profile, goal, scan?.confirmedData) };
}

async function loadHistory(userId: string): Promise<ExerciseHistoryById> {
  const database = requireDatabase();
  const rows = await database
    .select({
      sessionId: workoutSessions.id,
      exerciseId: workoutSetLogs.exerciseId,
      completedAt: workoutSessions.completedAt,
      exerciseType: workoutSetLogs.exerciseType,
      loadKg: workoutSetLogs.loadKg,
      reps: workoutSetLogs.reps,
      externalLoadKg: workoutSetLogs.externalLoadKg,
      durationSeconds: workoutSetLogs.durationSeconds,
      distanceMeters: workoutSetLogs.distanceMeters,
      assistanceKg: workoutSetLogs.assistanceKg,
    })
    .from(workoutSetLogs)
    .innerJoin(workoutSessions, eq(workoutSessions.id, workoutSetLogs.sessionId))
    .where(and(eq(workoutSessions.userId, userId), eq(workoutSessions.status, 'completed')))
    .orderBy(asc(workoutSessions.completedAt), asc(workoutSetLogs.setNumber));

  const bySession = new Map<string, ExerciseHistory>();
  for (const row of rows) {
    if (!row.completedAt) continue;
    const key = `${row.exerciseId}:${row.sessionId}`;
    const existing = bySession.get(key) ?? {
      exerciseId: row.exerciseId,
      completedAt: row.completedAt.toISOString(),
      sets: [],
    };
    const set = toLoggedSet(row.exerciseType, row);
    if (set) existing.sets.push(set);
    bySession.set(key, existing);
  }
  const result = new Map<string, ExerciseHistory[]>();
  for (const history of bySession.values()) {
    const entries = result.get(history.exerciseId) ?? [];
    entries.push(history);
    result.set(history.exerciseId, entries);
  }
  return result;
}

export async function getExerciseHistory(userId: string, exerciseId: string) {
  const history = await loadHistory(userId);
  return history.get(exerciseId) ?? [];
}

function toLoggedSet(
  type: string,
  row: {
    loadKg: number | null;
    reps: number | null;
    externalLoadKg: number | null;
    durationSeconds: number | null;
    distanceMeters: number | null;
    assistanceKg: number | null;
  },
): LoggedSet | null {
  if (type === 'weight_reps' && row.loadKg != null && row.reps != null) {
    return { exerciseType: 'weight_reps', loadKg: row.loadKg, reps: row.reps };
  }
  if (type === 'bodyweight_reps' && row.reps != null) {
    return {
      exerciseType: 'bodyweight_reps',
      reps: row.reps,
      ...(row.externalLoadKg == null ? {} : { externalLoadKg: row.externalLoadKg }),
    };
  }
  if (type === 'duration' && row.durationSeconds != null) {
    return { exerciseType: 'duration', durationSeconds: row.durationSeconds };
  }
  if (type === 'distance_duration' && row.distanceMeters != null && row.durationSeconds != null) {
    return {
      exerciseType: 'distance_duration',
      distanceMeters: row.distanceMeters,
      durationSeconds: row.durationSeconds,
    };
  }
  if (type === 'assisted_bodyweight' && row.assistanceKg != null && row.reps != null) {
    return { exerciseType: 'assisted_bodyweight', assistanceKg: row.assistanceKg, reps: row.reps };
  }
  return null;
}

async function loadPlanRows(userId: string, planId: string) {
  const database = requireDatabase();
  const [plan] = await database
    .select()
    .from(workoutPlans)
    .where(and(eq(workoutPlans.id, planId), eq(workoutPlans.userId, userId)));
  if (!plan) return null;
  const days = await database
    .select()
    .from(workoutDays)
    .where(eq(workoutDays.planId, plan.id))
    .orderBy(asc(workoutDays.sequence));
  const allExercises = await Promise.all(
    days.map(async (day) => ({
      day,
      exercises: await database
        .select()
        .from(workoutExercises)
        .where(eq(workoutExercises.workoutDayId, day.id))
        .orderBy(asc(workoutExercises.sequence)),
    })),
  );
  return { plan, days: allExercises };
}

function toPersistedPlan(
  rows: NonNullable<Awaited<ReturnType<typeof loadPlanRows>>>,
): PersistedWorkoutPlan {
  const profile = rows.plan.profileSnapshot as FitnessProfile;
  return {
    id: rows.plan.id,
    version: '1',
    status: rows.plan.status,
    startsAt: rows.plan.startsAt,
    templateKey: rows.plan.templateKey as WorkoutPlan['templateKey'],
    templateVersion: '1',
    weekNumber: 1,
    generatedFrom: {
      goal: profile.goal,
      trainingDaysPerWeek: profile.trainingDaysPerWeek,
      sessionDurationMinutes: profile.sessionDurationMinutes,
    },
    days: rows.days.map(({ day, exercises }) => ({
      id: day.id,
      key: day.dayKey,
      name: day.name,
      sequence: day.sequence,
      exercises: exercises.map((exercise) => {
        const catalogExercise = getExercise(exercise.exerciseId);
        if (!catalogExercise || !('movementPattern' in catalogExercise)) {
          throw new WorkoutValidationError(
            `Unknown exercise in persisted plan: ${exercise.exerciseId}`,
          );
        }
        return {
          slot: { pattern: catalogExercise.movementPattern, priority: 1 as const },
          exercise: catalogExercise,
          score: 0,
          prescription: {
            sets: exercise.sets,
            restSeconds: exercise.restSeconds,
            effortGuidance: exercise.effortGuidance,
            ...(exercise.repMin == null || exercise.repMax == null
              ? {}
              : { repRange: { min: exercise.repMin, max: exercise.repMax } }),
            ...(exercise.durationMinSeconds == null || exercise.durationMaxSeconds == null
              ? {}
              : {
                  durationSecondsRange: {
                    min: exercise.durationMinSeconds,
                    max: exercise.durationMaxSeconds,
                  },
                }),
            ...(exercise.distanceMinMeters == null || exercise.distanceMaxMeters == null
              ? {}
              : {
                  distanceMetersRange: {
                    min: exercise.distanceMinMeters,
                    max: exercise.distanceMaxMeters,
                  },
                }),
          },
        };
      }),
    })),
  };
}

function planExerciseValues(exercise: PlannedWorkoutDay['exercises'][number]) {
  const prescription = exercise.prescription;
  return {
    exerciseId: exercise.exercise.exerciseId,
    sequence: 0,
    exerciseType: exercise.exercise.exerciseType,
    sets: prescription.sets,
    repMin: prescription.repRange?.min,
    repMax: prescription.repRange?.max,
    durationMinSeconds: prescription.durationSecondsRange?.min,
    durationMaxSeconds: prescription.durationSecondsRange?.max,
    distanceMinMeters: prescription.distanceMetersRange?.min,
    distanceMaxMeters: prescription.distanceMetersRange?.max,
    restSeconds: prescription.restSeconds,
    effortGuidance: prescription.effortGuidance,
  };
}

export async function getOrCreateWorkoutPlan(userId: string) {
  const database = requireDatabase();
  const [active] = await database
    .select({ id: workoutPlans.id })
    .from(workoutPlans)
    .where(and(eq(workoutPlans.userId, userId), eq(workoutPlans.status, 'active')))
    .orderBy(desc(workoutPlans.createdAt))
    .limit(1);
  if (active) {
    const rows = await loadPlanRows(userId, active.id);
    if (rows) return toPersistedPlan(rows);
  }

  const { canonical, goal } = await loadProfileForUser(userId);
  const history = await loadHistory(userId);
  const plan = generateWorkoutPlan(canonical, { history });
  const persisted = await database.transaction(async (tx) => {
    const [created] = await tx
      .insert(workoutPlans)
      .values({
        userId,
        goalId: goal.id,
        version: workoutPlanVersion,
        templateKey: plan.templateKey,
        startsAt: new Date(),
        profileSnapshot: canonical,
      })
      .returning();
    for (const day of plan.days) {
      const [createdDay] = await tx
        .insert(workoutDays)
        .values({ planId: created.id, dayKey: day.key, name: day.name, sequence: day.sequence })
        .returning();
      for (const [sequence, exercise] of day.exercises.entries()) {
        await tx.insert(workoutExercises).values({
          workoutDayId: createdDay.id,
          ...planExerciseValues(exercise),
          sequence: sequence + 1,
        });
      }
    }
    return created;
  });
  const rows = await loadPlanRows(userId, persisted.id);
  if (!rows) throw new Error('Could not load the generated workout plan');
  return toPersistedPlan(rows);
}

export async function getWorkoutPlan(userId: string) {
  const database = requireDatabase();
  const [active] = await database
    .select({ id: workoutPlans.id })
    .from(workoutPlans)
    .where(and(eq(workoutPlans.userId, userId), eq(workoutPlans.status, 'active')))
    .orderBy(desc(workoutPlans.createdAt))
    .limit(1);
  if (!active) return null;
  const rows = await loadPlanRows(userId, active.id);
  return rows ? toPersistedPlan(rows) : null;
}

export async function startWorkoutSession(userId: string, workoutDayId: string) {
  const database = requireDatabase();
  const [day] = await database
    .select({ day: workoutDays, plan: workoutPlans })
    .from(workoutDays)
    .innerJoin(workoutPlans, eq(workoutPlans.id, workoutDays.planId))
    .where(and(eq(workoutDays.id, workoutDayId), eq(workoutPlans.userId, userId)));
  if (!day) throw new WorkoutValidationError('Workout day not found');
  const [existing] = await database
    .select()
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.userId, userId),
        eq(workoutSessions.workoutDayId, workoutDayId),
        eq(workoutSessions.status, 'in_progress'),
      ),
    )
    .orderBy(desc(workoutSessions.startedAt))
    .limit(1);
  if (existing) return getWorkoutSession(userId, existing.id);
  const [session] = await database
    .insert(workoutSessions)
    .values({ userId, workoutDayId, startedAt: new Date() })
    .returning();
  const planned = await database
    .select()
    .from(workoutExercises)
    .where(eq(workoutExercises.workoutDayId, workoutDayId))
    .orderBy(asc(workoutExercises.sequence));
  for (const exercise of planned) {
    await database.insert(workoutExerciseSessions).values({
      sessionId: session.id,
      workoutExerciseId: exercise.id,
      exerciseId: exercise.exerciseId,
      sequence: exercise.sequence,
    });
  }
  return getWorkoutSession(userId, session.id);
}

export async function getWorkoutSession(
  userId: string,
  sessionId: string,
): Promise<WorkoutSessionDetail | null> {
  const database = requireDatabase();
  const [session] = await database
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)));
  if (!session) return null;
  const exerciseSessions = await database
    .select({ exerciseSession: workoutExerciseSessions, planned: workoutExercises })
    .from(workoutExerciseSessions)
    .innerJoin(workoutExercises, eq(workoutExercises.id, workoutExerciseSessions.workoutExerciseId))
    .where(eq(workoutExerciseSessions.sessionId, session.id))
    .orderBy(asc(workoutExerciseSessions.sequence));
  const logs = await database
    .select()
    .from(workoutSetLogs)
    .where(eq(workoutSetLogs.sessionId, session.id))
    .orderBy(asc(workoutSetLogs.setNumber));
  return {
    id: session.id,
    workoutDayId: session.workoutDayId,
    status: session.status,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    durationSeconds: session.durationSeconds,
    exercises: exerciseSessions.map(({ exerciseSession, planned }) => ({
      id: exerciseSession.id,
      workoutExerciseId: planned.id,
      exerciseId: planned.exerciseId,
      sequence: planned.sequence,
      exerciseType: planned.exerciseType,
      sets: planned.sets,
      repMin: planned.repMin,
      repMax: planned.repMax,
      durationMinSeconds: planned.durationMinSeconds,
      durationMaxSeconds: planned.durationMaxSeconds,
      distanceMinMeters: planned.distanceMinMeters,
      distanceMaxMeters: planned.distanceMaxMeters,
      restSeconds: planned.restSeconds,
      effortGuidance: planned.effortGuidance,
      logs: logs.filter((log) => log.workoutExerciseSessionId === exerciseSession.id),
    })),
  };
}

export async function logWorkoutSet(userId: string, sessionId: string, input: WorkoutSetInput) {
  const database = requireDatabase();
  const [session] = await database
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.userId, userId)));
  if (!session) throw new WorkoutValidationError('Workout session not found');
  if (session.status !== 'in_progress')
    throw new WorkoutValidationError('This workout is already complete');
  const [exerciseSession] = await database
    .select({ current: workoutExerciseSessions, planned: workoutExercises })
    .from(workoutExerciseSessions)
    .innerJoin(workoutExercises, eq(workoutExercises.id, workoutExerciseSessions.workoutExerciseId))
    .where(
      and(
        eq(workoutExerciseSessions.id, input.workoutExerciseSessionId),
        eq(workoutExerciseSessions.sessionId, session.id),
      ),
    );
  if (!exerciseSession) throw new WorkoutValidationError('Workout exercise not found');
  if (
    exerciseSession.current.exerciseId !== input.exerciseId ||
    exerciseSession.planned.exerciseType !== input.exerciseType
  ) {
    throw new WorkoutValidationError('The exercise type or ID does not match the planned exercise');
  }
  if (input.setNumber > exerciseSession.planned.sets)
    throw new WorkoutValidationError('That set is outside the prescription');
  const completedLogs = await database
    .select({ setNumber: workoutSetLogs.setNumber })
    .from(workoutSetLogs)
    .where(eq(workoutSetLogs.workoutExerciseSessionId, input.workoutExerciseSessionId))
    .orderBy(asc(workoutSetLogs.setNumber));
  const nextSetNumber = getNextWorkoutSetNumber(completedLogs.map((log) => log.setNumber));
  if (input.setNumber !== nextSetNumber) {
    if (completedLogs.some((log) => log.setNumber === input.setNumber))
      throw new WorkoutValidationError('That set has already been completed');
    throw new WorkoutValidationError(`Complete set ${nextSetNumber} next`);
  }
  const { workoutExerciseSessionId, setNumber, exerciseId, exerciseType, ...values } = input;
  const [log] = await database
    .insert(workoutSetLogs)
    .values({
      sessionId: session.id,
      workoutExerciseSessionId,
      setNumber,
      exerciseId,
      exerciseType,
      completedAt: new Date(),
      ...values,
    })
    .returning();
  return log;
}

export async function completeWorkoutSession(userId: string, sessionId: string) {
  const database = requireDatabase();
  const current = await getWorkoutSession(userId, sessionId);
  if (!current) throw new WorkoutValidationError('Workout session not found');
  if (current.status === 'completed') return current;
  const requiredSets = current.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const completedSets = current.exercises.reduce((sum, exercise) => sum + exercise.logs.length, 0);
  if (completedSets < requiredSets)
    throw new WorkoutValidationError('Complete all prescribed sets before finishing');
  const completedAt = new Date();
  await database
    .update(workoutSessions)
    .set({
      status: 'completed',
      completedAt,
      durationSeconds: Math.max(
        0,
        Math.round((completedAt.getTime() - current.startedAt.getTime()) / 1000),
      ),
      updatedAt: completedAt,
    })
    .where(
      and(
        eq(workoutSessions.id, sessionId),
        eq(workoutSessions.userId, userId),
        eq(workoutSessions.status, 'in_progress'),
      ),
    );
  return getWorkoutSession(userId, sessionId);
}

export async function listWorkoutSessions(userId: string) {
  const database = requireDatabase();
  return database
    .select({ session: workoutSessions, day: workoutDays })
    .from(workoutSessions)
    .innerJoin(workoutDays, eq(workoutDays.id, workoutSessions.workoutDayId))
    .where(eq(workoutSessions.userId, userId))
    .orderBy(desc(workoutSessions.startedAt));
}

export async function getProgressionForExercise(
  userId: string,
  sessionId: string,
  exerciseId: string,
) {
  const current = await getWorkoutSession(userId, sessionId);
  const currentExercise = current?.exercises.find((exercise) => exercise.exerciseId === exerciseId);
  const exercise = getExercise(exerciseId);
  if (!currentExercise || !exercise || !('progressionType' in exercise)) return null;
  const histories = await loadHistory(userId);
  const history = histories.get(exerciseId) ?? [];
  return recommendProgression(
    exercise,
    {
      sets: currentExercise.sets,
      restSeconds: currentExercise.restSeconds,
      effortGuidance: currentExercise.effortGuidance,
      ...(currentExercise.repMin == null || currentExercise.repMax == null
        ? {}
        : { repRange: { min: currentExercise.repMin, max: currentExercise.repMax } }),
      ...(currentExercise.durationMinSeconds == null || currentExercise.durationMaxSeconds == null
        ? {}
        : {
            durationSecondsRange: {
              min: currentExercise.durationMinSeconds,
              max: currentExercise.durationMaxSeconds,
            },
          }),
      ...(currentExercise.distanceMinMeters == null || currentExercise.distanceMaxMeters == null
        ? {}
        : {
            distanceMetersRange: {
              min: currentExercise.distanceMinMeters,
              max: currentExercise.distanceMaxMeters,
            },
          }),
    },
    history,
  );
}
