import { describe, expect, it } from 'vitest';

import {
  EFFORT_GUIDANCE,
  filterExerciseCandidates,
  generateWorkoutPlan,
  getNextWorkoutDay,
  getTemplateDays,
  normalizeFitnessProfile,
  recommendProgression,
  requiredPatterns,
  selectTemplate,
  slotsForDuration,
  workoutTemplates,
} from './workout-engine';
import { getCuratedExercises } from './exercise-library';
import type { FitnessProfile } from './workout-engine';

const input = {
  profile: {
    age: 31,
    sex: 'female',
    heightCm: 175,
    currentWeightKg: 68.4,
    experienceLevel: 'beginner',
    activityLevel: 'moderate',
    equipmentContext: 'Standard gym',
    limitationsText: '',
  },
  goal: { goalType: 'recomposition', trainingDaysPerWeek: 3, sessionDurationMinutes: 60 },
  bodyComposition: {
    core: { bodyFatPercentage: 26.6, skeletalMuscleMassKg: 25.4, weightKg: 70 },
    contextual: { bmrKcal: 1450 },
    segmentalLean: { leftArmKg: 2.1, rightArmKg: 2.2, trunkKg: 25, leftLegKg: 8, rightLegKg: 8.1 },
  },
} as const;

function profile(overrides: Partial<FitnessProfile> = {}): FitnessProfile {
  return {
    ...normalizeFitnessProfile(input),
    ...overrides,
  };
}

describe('canonical fitness profile', () => {
  it('normalizes M1 values without allowing scan values to overwrite confirmed profile values', () => {
    const result = normalizeFitnessProfile(input);
    expect(result.weightKg).toBe(68.4);
    expect(result.experience).toBe('beginner');
    expect(result.goal).toBe('recomposition');
    expect(result.bodyComposition?.bodyFatPercentage).toBe(26.6);
    expect(result.bodyComposition?.segmentalLean?.leftArmKg).toBe(2.1);
    expect(result.equipment).toContain('machine');
  });

  it('parses equipment mentioned in a home-gym description', () => {
    const result = normalizeFitnessProfile({
      ...input,
      profile: { ...input.profile, equipmentContext: 'Home gym with dumbbells and a bench' },
    });
    expect(result.environment).toBe('home_gym');
    expect(result.equipment).toEqual(expect.arrayContaining(['bodyweight', 'dumbbell', 'bench']));
    expect(result.equipment).not.toContain('machine');
  });

  it('safely omits absent optional scan data and rejects missing confirmed inputs', () => {
    const withoutScan = normalizeFitnessProfile({ ...input, bodyComposition: undefined });
    expect(withoutScan.bodyComposition).toBeUndefined();
    expect(() =>
      normalizeFitnessProfile({ ...input, profile: { ...input.profile, age: null } }),
    ).toThrow('Missing confirmed age');
  });
});

describe('program templates and slots', () => {
  it.each([
    [2, 'full_body'],
    [3, 'alternating_full_body'],
    [4, 'upper_lower'],
    [5, 'upper_lower_full_body'],
  ] as const)('maps %i training days to the approved %s template', (days, key) => {
    expect(selectTemplate({ trainingDaysPerWeek: days }).key).toBe(key);
  });

  it('alternates all three sessions between A and B each week', () => {
    const template = workoutTemplates.alternating_full_body;
    expect(getTemplateDays(template, 1).map((day) => day.name)).toEqual([
      'Full Body A',
      'Full Body B',
      'Full Body A',
    ]);
    expect(getTemplateDays(template, 2).map((day) => day.name)).toEqual([
      'Full Body B',
      'Full Body A',
      'Full Body B',
    ]);
  });

  it('keeps priority-one movement coverage in short sessions', () => {
    const slots = workoutTemplates.full_body.days[0].slots;
    expect(requiredPatterns(slotsForDuration(slots, 30))).toEqual([
      'squat',
      'horizontal_push',
      'horizontal_pull',
    ]);
  });
});

describe('deterministic exercise selection and plans', () => {
  it('filters unavailable equipment and limitation conflicts before scoring', () => {
    const candidates = filterExerciseCandidates(
      profile({ equipment: ['bodyweight'], limitations: ['knee discomfort'] }),
      { pattern: 'horizontal_push', priority: 1 },
      getCuratedExercises(),
    );
    expect(candidates.map((exercise) => exercise.exerciseId)).toEqual(['exercise-push-up']);
  });

  it('keeps a bodyweight-only profile usable when equipment slots are unavailable', () => {
    const plan = generateWorkoutPlan(
      profile({ environment: 'limited_equipment', equipment: ['bodyweight'] }),
    );
    expect(plan.days[0].exercises.length).toBeGreaterThan(0);
    expect(
      plan.days[0].exercises.every((item) =>
        item.exercise.requiredEquipment.every((equipment) => equipment === 'bodyweight'),
      ),
    ).toBe(true);
  });

  it('generates reproducible plans with volume adjusted by session duration', () => {
    const shortPlan = generateWorkoutPlan(profile({ sessionDurationMinutes: 30 }));
    const standardPlan = generateWorkoutPlan(profile({ sessionDurationMinutes: 60 }));
    expect(shortPlan).toEqual(generateWorkoutPlan(profile({ sessionDurationMinutes: 30 })));
    expect(shortPlan.days).toHaveLength(3);
    expect(shortPlan.days[0].exercises).toHaveLength(3);
    expect(standardPlan.days[0].exercises.length).toBeGreaterThan(
      shortPlan.days[0].exercises.length,
    );
    expect(
      standardPlan.days[0].exercises.every(
        (exercise) => exercise.prescription.effortGuidance === EFFORT_GUIDANCE,
      ),
    ).toBe(true);
  });

  it('advances through plan days and alternates the next week', () => {
    const plan = generateWorkoutPlan(profile());
    expect(getNextWorkoutDay(plan, []).name).toBe('Full Body A');
    expect(
      getNextWorkoutDay(plan, [{ workoutDayKey: plan.days[0].key, completedAt: '2026-08-01' }])
        .name,
    ).toBe('Full Body B');
    expect(
      getNextWorkoutDay(
        plan,
        plan.days.map((day) => ({ workoutDayKey: day.key, completedAt: '2026-08-01' })),
      ).name,
    ).toBe('Full Body B');
    expect(
      getNextWorkoutDay(plan, [
        ...plan.days.map((day) => ({ workoutDayKey: day.key, completedAt: '2026-08-01' })),
        { workoutDayKey: plan.days[1].key, completedAt: '2026-08-02' },
      ]).name,
    ).toBe('Full Body A');
  });
});

describe('type-aware progression', () => {
  it('uses double progression for loaded exercises', () => {
    const exercise = getCuratedExercises().find(
      (item) => item.exerciseId === 'exercise-dumbbell-bench-press',
    )!;
    const prescription = {
      sets: 3,
      restSeconds: 120,
      repRange: { min: 8, max: 12 },
      effortGuidance: EFFORT_GUIDANCE,
    };
    expect(recommendProgression(exercise, prescription, [])).toMatchObject({
      kind: 'starting_guidance',
    });
    expect(
      recommendProgression(exercise, prescription, [
        {
          exerciseId: exercise.exerciseId,
          completedAt: '2026-08-01',
          sets: [
            { exerciseType: 'weight_reps', loadKg: 20, reps: 12 },
            { exerciseType: 'weight_reps', loadKg: 20, reps: 12 },
            { exerciseType: 'weight_reps', loadKg: 20, reps: 12 },
          ],
        },
      ]),
    ).toMatchObject({ kind: 'increase', nextLoadKg: 22.5 });
  });

  it('reduces assistance after an assisted-bodyweight exercise reaches its range', () => {
    const exercise = getCuratedExercises().find(
      (item) => item.exerciseId === 'exercise-assisted-pull-up',
    )!;
    const prescription = {
      sets: 3,
      restSeconds: 120,
      repRange: { min: 6, max: 12 },
      effortGuidance: EFFORT_GUIDANCE,
    };
    expect(
      recommendProgression(exercise, prescription, [
        {
          exerciseId: exercise.exerciseId,
          completedAt: '2026-08-01',
          sets: [
            { exerciseType: 'assisted_bodyweight', assistanceKg: 50, reps: 12 },
            { exerciseType: 'assisted_bodyweight', assistanceKg: 50, reps: 12 },
            { exerciseType: 'assisted_bodyweight', assistanceKg: 50, reps: 12 },
          ],
        },
      ]),
    ).toMatchObject({ kind: 'less_assistance', nextAssistanceKg: 47.5 });
  });

  it('does not reduce load after one underperforming session', () => {
    const exercise = getCuratedExercises().find(
      (item) => item.exerciseId === 'exercise-dumbbell-bench-press',
    )!;
    const prescription = {
      sets: 3,
      restSeconds: 120,
      repRange: { min: 8, max: 12 },
      effortGuidance: EFFORT_GUIDANCE,
    };
    const session = {
      exerciseId: exercise.exerciseId,
      completedAt: '2026-08-01',
      sets: [
        { exerciseType: 'weight_reps' as const, loadKg: 20, reps: 5 },
        { exerciseType: 'weight_reps' as const, loadKg: 20, reps: 5 },
        { exerciseType: 'weight_reps' as const, loadKg: 20, reps: 5 },
      ],
    };
    expect(recommendProgression(exercise, prescription, [session])).toMatchObject({ kind: 'keep' });
  });
});
