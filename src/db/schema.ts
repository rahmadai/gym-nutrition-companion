import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
  varchar,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 320 }).notNull().unique(),
  passwordHash: text('password_hash'),
  name: varchar('name', { length: 120 }),
  emailVerified: timestamp('email_verified', { withTimezone: true }),
  image: text('image'),
  ...timestamps,
});

export const accounts = pgTable(
  'accounts',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: text('token_type'),
    scope: text('scope'),
    id_token: text('id_token'),
    session_state: text('session_state'),
  },
  (table) => ({
    compositePk: primaryKey({ columns: [table.provider, table.providerAccountId] }),
  }),
);

export const sessions = pgTable('sessions', {
  sessionToken: text('session_token').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { withTimezone: true }).notNull(),
});

export const verificationTokens = pgTable(
  'verification_tokens',
  {
    identifier: text('identifier').notNull(),
    token: text('token').notNull(),
    expires: timestamp('expires', { withTimezone: true }).notNull(),
  },
  (table) => ({
    compositePk: primaryKey({ columns: [table.identifier, table.token] }),
  }),
);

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
  bmrSource: varchar('bmr_source', { length: 32 }),
  safetyStatus: varchar('safety_status', { length: 24 }).notNull().default('ready'),
  provenance: jsonb('provenance'),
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

export const workoutPlans = pgTable('workout_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  goalId: uuid('goal_id').references(() => fitnessGoals.id, { onDelete: 'set null' }),
  version: varchar('version', { length: 32 }).notNull(),
  templateKey: varchar('template_key', { length: 64 }).notNull(),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  status: varchar('status', { length: 24 }).notNull().default('active'),
  profileSnapshot: jsonb('profile_snapshot').notNull(),
  ...timestamps,
});

export const workoutDays = pgTable('workout_days', {
  id: uuid('id').defaultRandom().primaryKey(),
  planId: uuid('plan_id')
    .notNull()
    .references(() => workoutPlans.id, { onDelete: 'cascade' }),
  dayKey: varchar('day_key', { length: 64 }).notNull(),
  name: varchar('name', { length: 120 }).notNull(),
  sequence: integer('sequence').notNull(),
  ...timestamps,
});

export const workoutExercises = pgTable('workout_exercises', {
  id: uuid('id').defaultRandom().primaryKey(),
  workoutDayId: uuid('workout_day_id')
    .notNull()
    .references(() => workoutDays.id, { onDelete: 'cascade' }),
  exerciseId: varchar('exercise_id', { length: 160 }).notNull(),
  sequence: integer('sequence').notNull(),
  exerciseType: varchar('exercise_type', { length: 32 }).notNull(),
  sets: integer('sets').notNull(),
  repMin: integer('rep_min'),
  repMax: integer('rep_max'),
  durationMinSeconds: integer('duration_min_seconds'),
  durationMaxSeconds: integer('duration_max_seconds'),
  distanceMinMeters: integer('distance_min_meters'),
  distanceMaxMeters: integer('distance_max_meters'),
  restSeconds: integer('rest_seconds').notNull(),
  effortGuidance: text('effort_guidance').notNull(),
  ...timestamps,
});

export const workoutSessions = pgTable('workout_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  workoutDayId: uuid('workout_day_id')
    .notNull()
    .references(() => workoutDays.id, { onDelete: 'restrict' }),
  status: varchar('status', { length: 24 }).notNull().default('in_progress'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  durationSeconds: integer('duration_seconds'),
  ...timestamps,
});

export const workoutExerciseSessions = pgTable('workout_exercise_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => workoutSessions.id, { onDelete: 'cascade' }),
  workoutExerciseId: uuid('workout_exercise_id')
    .notNull()
    .references(() => workoutExercises.id, { onDelete: 'restrict' }),
  exerciseId: varchar('exercise_id', { length: 160 }).notNull(),
  sequence: integer('sequence').notNull(),
  ...timestamps,
});

export const workoutSetLogs = pgTable('workout_set_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => workoutSessions.id, { onDelete: 'cascade' }),
  workoutExerciseSessionId: uuid('workout_exercise_session_id')
    .notNull()
    .references(() => workoutExerciseSessions.id, { onDelete: 'cascade' }),
  exerciseId: varchar('exercise_id', { length: 160 }).notNull(),
  setNumber: integer('set_number').notNull(),
  exerciseType: varchar('exercise_type', { length: 32 }).notNull(),
  loadKg: real('load_kg'),
  reps: integer('reps'),
  externalLoadKg: real('external_load_kg'),
  durationSeconds: integer('duration_seconds'),
  distanceMeters: real('distance_meters'),
  assistanceKg: real('assistance_kg'),
  completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
  ...timestamps,
});

export const mealAnalyses = pgTable('meal_analyses', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  storageKey: text('storage_key').notNull(),
  mimeType: varchar('mime_type', { length: 64 }).notNull(),
  rawAnalysis: jsonb('raw_analysis'),
  status: varchar('status', { length: 24 }).notNull().default('uploaded'),
  errorMessage: text('error_message'),
  ...timestamps,
});

export const meals = pgTable('meals', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  eatenAt: timestamp('eaten_at', { withTimezone: true }).notNull(),
  name: varchar('name', { length: 160 }).notNull(),
  imageStorageKey: text('image_storage_key'),
  provenance: jsonb('provenance'),
  ...timestamps,
});
export const foodItems = pgTable('food_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  mealId: uuid('meal_id')
    .notNull()
    .references(() => meals.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 160 }).notNull(),
  servingDescription: text('serving_description').notNull().default(''),
  portionGrams: real('portion_grams'),
  caloriesKcal: integer('calories_kcal').notNull(),
  proteinG: real('protein_g').notNull(),
  carbsG: real('carbs_g').notNull(),
  fatG: real('fat_g').notNull(),
  provenance: jsonb('provenance'),
  ...timestamps,
});
export const dailyNutritionSummaries = pgTable('daily_nutrition_summaries', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  summaryDate: varchar('summary_date', { length: 10 }).notNull(),
  caloriesKcal: integer('calories_kcal').notNull().default(0),
  proteinG: real('protein_g').notNull().default(0),
  carbsG: real('carbs_g').notNull().default(0),
  fatG: real('fat_g').notNull().default(0),
  mealCount: integer('meal_count').notNull().default(0),
  trackingState: varchar('tracking_state', { length: 8 }).notNull().default('OPEN'),
  targetSnapshot: jsonb('target_snapshot'),
  ...timestamps,
}, (table) => [uniqueIndex('daily_nutrition_summaries_user_date_idx').on(table.userId, table.summaryDate)]);