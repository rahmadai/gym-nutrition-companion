import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 320 }).notNull().unique(),
  passwordHash: text('password_hash'),
  ...timestamps,
});

export const profiles = pgTable('profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  displayName: varchar('display_name', { length: 120 }),
  age: integer('age'),
  sex: varchar('sex', { length: 32 }),
  heightCm: real('height_cm'),
  currentWeightKg: real('current_weight_kg'),
  experienceLevel: varchar('experience_level', { length: 32 }),
  activityLevel: varchar('activity_level', { length: 32 }),
  equipmentContext: text('equipment_context'),
  limitationsText: text('limitations_text'),
  ...timestamps,
});

export const fitnessGoals = pgTable('fitness_goals', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  goalType: varchar('goal_type', { length: 32 }).notNull(),
  trainingDaysPerWeek: integer('training_days_per_week').notNull(),
  sessionDurationMinutes: integer('session_duration_minutes').notNull(),
  targetWeightKg: real('target_weight_kg'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  endedAt: timestamp('ended_at', { withTimezone: true }),
  status: varchar('status', { length: 24 }).notNull().default('active'),
  ...timestamps,
});

export const nutritionTargets = pgTable('nutrition_targets', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  effectiveFrom: timestamp('effective_from', { withTimezone: true }).notNull(),
  estimatedBmrKcal: integer('estimated_bmr_kcal'),
  estimatedTdeeKcal: integer('estimated_tdee_kcal'),
  calorieTargetKcal: integer('calorie_target_kcal'),
  proteinTargetG: integer('protein_target_g'),
  carbsTargetG: integer('carbs_target_g'),
  fatTargetG: integer('fat_target_g'),
  calculationMethod: varchar('calculation_method', { length: 80 }),
  calculationVersion: varchar('calculation_version', { length: 32 }),
  ...timestamps,
});

export const onboardingStates = pgTable('onboarding_states', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  currentStep: varchar('current_step', { length: 24 }).notNull().default('profile'),
  bodyScanSkipped: boolean('body_scan_skipped').notNull().default(false),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  ...timestamps,
});

export const bodyScans = pgTable('body_scans', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  storageKey: text('storage_key').notNull(),
  originalFilename: varchar('original_filename', { length: 255 }),
  mimeType: varchar('mime_type', { length: 64 }).notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  status: varchar('status', { length: 24 }).notNull().default('uploaded'),
  extractionData: jsonb('extraction_data'),
  confirmedData: jsonb('confirmed_data'),
  errorMessage: text('error_message'),
  ...timestamps,
});
