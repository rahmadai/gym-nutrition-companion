import type { WorkoutSlot, WorkoutTemplate, WorkoutTemplateDay } from './types';

const slot = (pattern: WorkoutSlot['pattern'], priority: WorkoutSlot['priority']): WorkoutSlot => ({
  pattern,
  priority,
});

const fullBodyA: WorkoutTemplateDay = {
  key: 'full_body_a',
  name: 'Full Body A',
  slots: [
    slot('squat', 1),
    slot('horizontal_push', 1),
    slot('horizontal_pull', 1),
    slot('hip_hinge', 2),
    slot('shoulder_isolation', 3),
    slot('core', 3),
  ],
};

const fullBodyB: WorkoutTemplateDay = {
  key: 'full_body_b',
  name: 'Full Body B',
  slots: [
    slot('lunge', 1),
    slot('vertical_push', 1),
    slot('vertical_pull', 1),
    slot('hip_hinge', 2),
    slot('shoulder_isolation', 3),
    slot('core', 3),
  ],
};

const upperA: WorkoutTemplateDay = {
  key: 'upper_a',
  name: 'Upper A',
  slots: [
    slot('horizontal_push', 1),
    slot('horizontal_pull', 1),
    slot('vertical_push', 2),
    slot('vertical_pull', 2),
    slot('biceps', 3),
    slot('triceps', 3),
  ],
};

const upperB: WorkoutTemplateDay = {
  key: 'upper_b',
  name: 'Upper B',
  slots: [
    slot('vertical_push', 1),
    slot('vertical_pull', 1),
    slot('horizontal_push', 2),
    slot('horizontal_pull', 2),
    slot('shoulder_isolation', 3),
    slot('triceps', 3),
  ],
};

const lowerA: WorkoutTemplateDay = {
  key: 'lower_a',
  name: 'Lower A',
  slots: [
    slot('squat', 1),
    slot('hip_hinge', 1),
    slot('lunge', 2),
    slot('calves', 3),
    slot('core', 3),
  ],
};

const lowerB: WorkoutTemplateDay = {
  key: 'lower_b',
  name: 'Lower B',
  slots: [
    slot('lunge', 1),
    slot('squat', 1),
    slot('hip_hinge', 2),
    slot('calves', 3),
    slot('core', 3),
  ],
};

export const workoutTemplates: Record<WorkoutTemplate['key'], WorkoutTemplate> = {
  full_body: { key: 'full_body', version: '1', name: 'Full Body', days: [fullBodyA, fullBodyB] },
  alternating_full_body: {
    key: 'alternating_full_body',
    version: '1',
    name: 'Alternating Full Body',
    days: [fullBodyA, fullBodyB],
  },
  upper_lower: {
    key: 'upper_lower',
    version: '1',
    name: 'Upper / Lower',
    days: [upperA, lowerA, upperB, lowerB],
  },
  upper_lower_full_body: {
    key: 'upper_lower_full_body',
    version: '1',
    name: 'Upper / Lower / Full Body',
    days: [upperA, lowerA, fullBodyA, upperB, lowerB],
  },
};
