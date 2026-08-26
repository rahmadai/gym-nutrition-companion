import { describe, expect, it } from 'vitest';

import {
  curatedExerciseDefinitions,
  findExercises,
  getCuratedExercises,
  getExercise,
  getExerciseAssetUrl,
  getExerciseFrameRoute,
  getExercisesByMovementPattern,
  WORKOUT_GUIDE_VERSION,
} from './exercise-library';
import { readExerciseFrame } from './exercise-library/server-assets';

describe('Workout Guide adapter', () => {
  it('smoke-tests the pinned package and its actual frame assets', async () => {
    expect(WORKOUT_GUIDE_VERSION).toBe('1.0.0');
    const benchPress = getExercise('exercise-bench-press');
    expect(benchPress?.exerciseId).toBe('exercise-bench-press');
    expect(benchPress?.slug).toBe('bench-press');
    expect(benchPress?.frames).toHaveLength(3);
    expect(benchPress?.frames[0].format).toBe('png');

    const frame = await readExerciseFrame('bench-press', 1);
    expect(frame?.bytes.subarray(0, 8)).toEqual(
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  });

  it('keeps package-specific asset URLs and app routes behind the adapter', () => {
    expect(getExerciseAssetUrl('bench-press', 1, 'https://example.test/')).toBe(
      'https://example.test/assets/bench-press/frame-1.png',
    );
    expect(getExerciseFrameRoute('bench-press', 2)).toBe(
      '/api/exercises/exercise-bench-press/frames/2',
    );
  });

  it('resolves IDs and slugs to the same normalized exercise', () => {
    expect(getExercise('exercise-dumbbell-bench-press')?.name).toBe('Dumbbell Bench Press');
    expect(getExercise('dumbbell-bench-press')?.exerciseId).toBe('exercise-dumbbell-bench-press');
    expect(getExercise('not-an-exercise')).toBeNull();
  });

  it('exposes only the curated beginner catalog for personalized selection', () => {
    const curated = getCuratedExercises();
    expect(curated.length).toBeGreaterThanOrEqual(40);
    expect(curated.length).toBeLessThanOrEqual(60);
    expect(curated).toHaveLength(curatedExerciseDefinitions.length);
    expect(curated.every((exercise) => exercise.beginnerEligible)).toBe(true);
    expect(curated.some((exercise) => exercise.exerciseType === 'assisted_bodyweight')).toBe(true);
    expect(curated.some((exercise) => exercise.exerciseType === 'duration')).toBe(true);
    expect(curated.some((exercise) => exercise.exerciseType === 'distance_duration')).toBe(true);
    expect(curated.every((exercise) => exercise.coachingCues.length > 0)).toBe(true);
    expect(curated.every((exercise) => exercise.alternatives.length > 0)).toBe(true);
  });

  it('supports movement, equipment, exercise-type, and muscle filters', () => {
    expect(
      getExercisesByMovementPattern('horizontal_push').map((item) => item.exerciseId),
    ).toContain('exercise-dumbbell-bench-press');
    expect(
      findExercises({ curatedOnly: true, equipment: 'machine' }).every((item) =>
        'requiredEquipment' in item ? item.requiredEquipment.includes('machine') : false,
      ),
    ).toBe(true);
    expect(findExercises({ curatedOnly: true, exerciseType: 'assisted_bodyweight' })).toHaveLength(
      2,
    );
    expect(findExercises({ curatedOnly: true, muscleGroup: 'Chest' }).length).toBeGreaterThan(0);
    expect(
      findExercises({ query: 'bench press' }).some(
        (item) => item.exerciseId === 'exercise-dumbbell-bench-press',
      ),
    ).toBe(true);
  });
});
