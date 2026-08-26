import { describe, expect, it } from 'vitest';

import { workoutPlanVersion, workoutSetInputSchema } from './workouts';

const ids = {
  exerciseSession: '00000000-0000-4000-8000-000000000001',
};

describe('workout persistence validation', () => {
  it('keeps the persisted plan version explicit', () => {
    expect(workoutPlanVersion).toBe('1');
  });

  it('validates the fields required by each exercise logging model', () => {
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-dumbbell-bench-press',
        setNumber: 1,
        exerciseType: 'weight_reps',
        loadKg: 20,
        reps: 10,
      }).success,
    ).toBe(true);
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-push-up',
        setNumber: 1,
        exerciseType: 'bodyweight_reps',
        reps: 12,
      }).success,
    ).toBe(true);
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-plank',
        setNumber: 1,
        exerciseType: 'duration',
        durationSeconds: 30,
      }).success,
    ).toBe(true);
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-rowing',
        setNumber: 1,
        exerciseType: 'distance_duration',
        distanceMeters: 500,
        durationSeconds: 120,
      }).success,
    ).toBe(true);
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-assisted-pull-up',
        setNumber: 1,
        exerciseType: 'assisted_bodyweight',
        assistanceKg: 50,
        reps: 8,
      }).success,
    ).toBe(true);
  });

  it('rejects irrelevant values instead of coercing them to zero', () => {
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-plank',
        setNumber: 1,
        exerciseType: 'duration',
        durationSeconds: 30,
        loadKg: 0,
      }).success,
    ).toBe(false);
    expect(
      workoutSetInputSchema.safeParse({
        workoutExerciseSessionId: ids.exerciseSession,
        exerciseId: 'exercise-push-up',
        setNumber: 1,
        exerciseType: 'bodyweight_reps',
        reps: 10,
        externalLoadKg: 0,
      }).success,
    ).toBe(true);
  });
});
