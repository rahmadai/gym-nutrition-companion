import { normalizeEquipment } from '../exercise-library';

import type {
  BodyComposition,
  CanonicalProfileInput,
  FitnessProfile,
  SessionDurationMinutes,
  TrainingDaysPerWeek,
  TrainingEnvironment,
  TrainingExperience,
  WorkoutGoal,
} from './types';

const commercialGymEquipment = [
  'bodyweight',
  'dumbbell',
  'barbell',
  'bench',
  'plates',
  'machine',
  'cable',
  'pull_up_bar',
  'step',
  'support',
  'hyperextension_bench',
  'cardio_machine',
  'resistance_band',
  'wall',
];

const equipmentSignals: Array<[RegExp, string]> = [
  [/\bdumbbells?\b/, 'dumbbell'],
  [/\b(barbells?|bar)\b/, 'barbell'],
  [/\bbench\b/, 'bench'],
  [/\bplates?\b/, 'plates'],
  [/\bmachines?\b/, 'machine'],
  [/\bcable\b/, 'cable'],
  [/\bpull[ -]?up bar\b/, 'pull_up_bar'],
  [/\b(step|box)\b/, 'step'],
  [/\bsupport\b/, 'support'],
  [/\bhyperextension bench\b/, 'hyperextension_bench'],
  [/\b(resistance )?bands?\b/, 'resistance_band'],
  [/\b(treadmill|elliptical|bike|rowing|cardio)\b/, 'cardio_machine'],
  [/\bwall\b/, 'wall'],
];

function requiredNumber(value: number | null, label: string) {
  if (value === null || !Number.isFinite(value)) throw new Error(`Missing confirmed ${label}`);
  return value;
}

function mapExperience(value: string | null): TrainingExperience {
  if (value === 'new_to_gym' || value === 'new') return 'new';
  if (value === 'beginner') return 'beginner';
  if (value === 'intermediate') return 'intermediate';
  throw new Error('Missing or unsupported training experience');
}

function mapGoal(value: string): WorkoutGoal {
  if (['lose_fat', 'build_muscle', 'recomposition', 'general_fitness'].includes(value)) {
    return value as WorkoutGoal;
  }
  throw new Error('Missing or unsupported fitness goal');
}

function mapSex(value: string | null): FitnessProfile['sex'] {
  if (value === 'male' || value === 'female') return value;
  return 'unspecified';
}

function parseList(value: string | null | undefined) {
  return (value ?? '')
    .split(/[,;\n]/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function getEnvironment(context: string) {
  const normalized = context.toLowerCase();
  if (normalized.includes('limited') || normalized.includes('bodyweight only')) {
    return 'limited_equipment' as const;
  }
  if (normalized.includes('home')) return 'home_gym' as const;
  return 'commercial_gym' as const;
}

function getEquipment(context: string, environment: TrainingEnvironment) {
  const parsed = parseList(context).map(normalizeEquipment);
  if (parsed.length === 0 || environment === 'commercial_gym') return [...commercialGymEquipment];

  const equipment = new Set(['bodyweight']);
  const normalizedContext = context.toLowerCase();
  for (const [signal, item] of equipmentSignals) {
    if (signal.test(normalizedContext)) equipment.add(item);
  }
  for (const item of parsed) {
    if (commercialGymEquipment.includes(item)) equipment.add(item);
  }
  return [...equipment];
}

function getBodyComposition(input: CanonicalProfileInput): BodyComposition | undefined {
  const body = input.bodyComposition;
  if (!body) return undefined;
  const core = body.core;
  const segmentalLean = body.segmentalLean;
  const compact: BodyComposition = {};
  if (core?.bodyFatPercentage != null) compact.bodyFatPercentage = core.bodyFatPercentage;
  if (core?.skeletalMuscleMassKg != null) compact.skeletalMuscleMassKg = core.skeletalMuscleMassKg;
  if (core?.bodyFatMassKg != null) compact.bodyFatMassKg = core.bodyFatMassKg;
  if (body.contextual?.bmrKcal != null) compact.bmrKcal = body.contextual.bmrKcal;
  if (segmentalLean) {
    compact.segmentalLean = Object.fromEntries(
      Object.entries(segmentalLean).filter(([, value]) => value != null),
    ) as BodyComposition['segmentalLean'];
  }
  return Object.keys(compact).length ? compact : undefined;
}

export function normalizeFitnessProfile(input: CanonicalProfileInput): FitnessProfile {
  const days = input.goal.trainingDaysPerWeek;
  const duration = input.goal.sessionDurationMinutes;
  if (![2, 3, 4, 5].includes(days))
    throw new Error('Training frequency must be between 2 and 5 days');
  if (![30, 45, 60, 75].includes(duration)) throw new Error('Session duration is not supported');

  const context = input.profile.equipmentContext?.trim() || 'Standard gym';
  const environment = getEnvironment(context);
  return {
    age: requiredNumber(input.profile.age, 'age'),
    sex: mapSex(input.profile.sex),
    heightCm: requiredNumber(input.profile.heightCm, 'height'),
    weightKg: requiredNumber(input.profile.currentWeightKg, 'weight'),
    experience: mapExperience(input.profile.experienceLevel),
    goal: mapGoal(input.goal.goalType),
    trainingDaysPerWeek: days as TrainingDaysPerWeek,
    sessionDurationMinutes: duration as SessionDurationMinutes,
    environment,
    equipment: getEquipment(context, environment),
    limitations: parseList(input.profile.limitationsText),
    bodyComposition: getBodyComposition(input),
  };
}
