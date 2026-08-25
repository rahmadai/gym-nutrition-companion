# Gym Companion — Technical Architecture

**Status:** MVP architecture  
**Primary language:** TypeScript  
**Application style:** Modular monolith  
**Deployment target:** Personal Linux server initially  
**Client:** Mobile-first responsive web app / PWA

---

## 1. Architecture Goals

The MVP architecture should optimize for:

- fast solo-founder development;
- one primary language across frontend/backend/domain logic;
- easy Codex/Paperclip task boundaries;
- testable deterministic fitness logic;
- replaceable AI providers;
- self-hosting on a personal server;
- minimal operational overhead;
- a clean path to future scaling without premature microservices.

The architecture should intentionally avoid microservices during MVP.

---

## 2. Recommended Stack

### Application

- **Next.js** with App Router
- **TypeScript** with strict mode
- **React**
- **Tailwind CSS**
- **shadcn/ui** or equivalent accessible primitives

### Data

- **PostgreSQL**
- **Drizzle ORM**
- **Drizzle migrations**
- **Zod** for runtime validation and shared schemas

### Authentication

Use a self-hostable TypeScript-friendly authentication solution compatible with Next.js and PostgreSQL.

For MVP, support:

- email/password;
- secure session cookies;
- password reset when email delivery is available.

Keep authentication behind an internal adapter so the implementation can change later without leaking auth concerns into domain packages.

### AI

Use an internal AI-provider abstraction.

Capabilities required:

- image understanding;
- structured output;
- text generation for concise weekly explanations.

Do not couple domain logic to one model/provider.

### Storage

MVP should support an abstraction for user-uploaded images.

Initial production options:

1. persistent local filesystem volume on the personal server; or
2. S3-compatible object storage.

The application database stores metadata and object keys/paths, not image binary data.

The storage adapter must make it possible to migrate from local disk to S3-compatible storage later.

### Deployment

- Docker Compose recommended;
- reverse proxy via the user's existing preferred public ingress setup;
- application container;
- PostgreSQL container or existing PostgreSQL service;
- persistent volumes;
- HTTPS handled at the ingress/reverse-proxy layer.

Do not expose PostgreSQL publicly.

---

## 3. High-Level Architecture

```text
Browser / PWA
    │
    ▼
Next.js application
    │
    ├── UI / Server Components
    ├── Route Handlers / Server Actions
    ├── Auth adapter
    ├── Domain services
    │     ├── Workout Engine
    │     ├── Nutrition Engine
    │     ├── Progress Engine
    │     └── AI Orchestration
    │
    ├── PostgreSQL
    ├── Image Storage
    └── External AI Provider(s)
```

The MVP is a modular monolith: one deployable application with clear internal boundaries.

---

## 4. Repository Structure

Recommended structure:

```text
gym-companion/
├── apps/
│   └── web/
│       ├── app/
│       ├── components/
│       ├── lib/
│       └── public/
│
├── packages/
│   ├── database/
│   ├── workout-engine/
│   ├── nutrition-engine/
│   ├── progress-engine/
│   ├── exercise-library/
│   ├── ai/
│   └── shared/
│
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   └── UX.md
│
├── docker/
├── package.json
├── pnpm-workspace.yaml
└── turbo.json                # optional; only if useful
```

A monorepo is reasonable because domain packages will be reused by the web app and tests.

Do not add Turborepo merely because it is common. Use it only if it improves workspace task execution.

---

## 5. Package Responsibilities

## 5.1 `packages/shared`

Contains shared primitive types and schemas that do not belong to a specific domain.

Examples:

- IDs;
- date helpers;
- units;
- common error types;
- pagination types.

Avoid putting business logic here.

---

## 5.2 `packages/database`

Responsibilities:

- Drizzle schema;
- migrations;
- database client;
- repositories/queries;
- transaction helpers.

No UI logic.

---

## 5.3 `packages/exercise-library`

Responsibilities:

- normalized exercise catalog;
- mapping to local exercise assets;
- equipment metadata;
- muscle/group metadata;
- movement-pattern tags;
- substitution groups;
- search/filter helpers;
- attribution/license metadata required by the asset source.

The rest of the application should reference exercises by stable internal IDs.

Do not use arbitrary AI-generated exercise names in persisted workout plans.

---

## 5.4 `packages/workout-engine`

Pure TypeScript domain logic.

Inputs:

- goal;
- training experience;
- days/week;
- session duration;
- equipment context;
- limitations;
- workout history.

Outputs:

- program template;
- workout days;
- exercises;
- sets/reps/rest targets;
- substitutions;
- progression suggestions.

This package must not call the AI provider.

### Key concepts

- `WorkoutTemplate`
- `WorkoutPlan`
- `WorkoutDay`
- `PlannedExercise`
- `ProgressionState`
- `LoadSuggestion`

### Beginner progression

Use double progression as the default:

```text
rep range achieved on all prescribed sets
        ↓
suggest smallest reasonable load increase
```

If there is no exercise history, do not fabricate a load. Return a first-session guidance state instead.

---

## 5.5 `packages/nutrition-engine`

Pure TypeScript calculation logic.

Responsibilities:

- BMR estimation;
- activity/TDEE estimation;
- goal calorie adjustment;
- macro targets;
- daily intake aggregation;
- estimated energy balance;
- data completeness checks.

This package must not perform image recognition.

### Core formula concepts

Use a standard BMR formula as the default baseline. Store the formula name/version with calculated targets so recalculations are auditable.

```text
estimated TDEE = estimated BMR × activity factor
```

```text
daily energy balance = calories consumed - estimated daily expenditure
```

The engine must avoid double-counting exercise calories when the chosen activity factor already represents normal training activity.

### Goal adjustment

Goal adjustments must be conservative and configurable.

Do not hard-code aggressive deficits/surpluses into UI code.

---

## 5.6 `packages/progress-engine`

Responsibilities:

- rolling 7-day aggregates;
- workout adherence;
- protein adherence;
- weight trend calculations;
- nutrition-data completeness;
- structured progress status.

Example structured output:

```ts
interface WeeklyProgressSummary {
  periodStart: string;
  periodEnd: string;
  dataComplete: boolean;
  avgCalories?: number;
  avgEstimatedExpenditure?: number;
  avgEnergyBalance?: number;
  avgProteinGrams?: number;
  proteinTargetGrams?: number;
  workoutsCompleted: number;
  workoutsPlanned: number;
  weightStartKg?: number;
  weightEndKg?: number;
  status: 'on_track' | 'needs_attention' | 'insufficient_data';
  attentionAreas: Array<'nutrition' | 'protein' | 'training' | 'weight_trend'>;
}
```

AI explanation should be generated from a structure like this, not from raw database rows.

---

## 5.7 `packages/ai`

Responsibilities:

- provider adapters;
- structured prompts;
- model-specific request/response mapping;
- retry policy;
- response validation;
- confidence/uncertainty handling;
- logging of model usage without storing sensitive image contents unnecessarily.

Primary AI capabilities:

1. body-scan extraction;
2. food-photo analysis;
3. weekly progress explanation.

No workout programming logic should live in prompts.

---

## 6. AI Pipelines

## 6.1 Body scan extraction

```text
Uploaded image
    ↓
validate image type/size
    ↓
store original image
    ↓
vision model
    ↓
structured JSON
    ↓
Zod validation
    ↓
normalization / units
    ↓
user confirmation
    ↓
persist confirmed values
```

Example schema:

```ts
const BodyCompositionExtractionSchema = z.object({
  scanDate: z.string().optional(),
  weightKg: z.number().positive().optional(),
  bmi: z.number().positive().optional(),
  skeletalMuscleMassKg: z.number().positive().optional(),
  bodyFatMassKg: z.number().nonnegative().optional(),
  bodyFatPercentage: z.number().min(0).max(100).optional(),
  bmrKcal: z.number().positive().optional(),
  visceralFatLevel: z.number().nonnegative().optional(),
  waistHipRatio: z.number().positive().optional(),
  uncertainFields: z.array(z.string()).default([]),
});
```

Never save unconfirmed AI extraction directly as authoritative body data.

---

## 6.2 Food-photo analysis

```text
Meal image
    ↓
validate + store
    ↓
vision model
    ↓
structured food estimate
    ↓
Zod validation
    ↓
user edit/confirmation
    ↓
persist confirmed meal
    ↓
recalculate daily totals
```

Example schema:

```ts
const FoodAnalysisSchema = z.object({
  mealName: z.string(),
  items: z.array(z.object({
    name: z.string(),
    estimatedPortionGrams: z.number().positive().optional(),
    calories: z.number().nonnegative(),
    proteinGrams: z.number().nonnegative(),
    carbsGrams: z.number().nonnegative(),
    fatGrams: z.number().nonnegative(),
    confidence: z.number().min(0).max(1).optional(),
  })),
});
```

Totals should be recalculated from confirmed items server-side rather than trusted from a model-generated total.

---

## 6.3 Weekly progress explanation

```text
Validated weekly summary
    ↓
rule-based status
    ↓
AI explanation request
    ↓
short text response
    ↓
content/safety validation
    ↓
render insight card
```

The deterministic status is authoritative. The AI explains it.

If `dataComplete === false`, the AI should not invent a confident nutrition interpretation.

---

## 7. Data Model

Recommended initial schema.

## 7.1 Users and profiles

### `users`

- `id`
- `email`
- `password_hash` or auth-provider reference
- `created_at`
- `updated_at`

### `profiles`

- `user_id`
- `display_name`
- `age`
- `sex`
- `height_cm`
- `current_weight_kg`
- `experience_level`
- `activity_level`
- `equipment_context`
- `limitations_text`
- `created_at`
- `updated_at`

---

## 7.2 Body composition

### `body_scans`

- `id`
- `user_id`
- `scan_date`
- `weight_kg`
- `bmi`
- `body_fat_percentage`
- `body_fat_mass_kg`
- `skeletal_muscle_mass_kg`
- `bmr_kcal`
- `visceral_fat_level`
- `waist_hip_ratio`
- `source_image_key`
- `extraction_provider`
- `extraction_model`
- `created_at`

Persist confirmed values only in the main measurement columns.

Optional raw extraction JSON may be stored separately with a retention policy for debugging.

---

## 7.3 Goals and targets

### `fitness_goals`

- `id`
- `user_id`
- `goal_type`
- `training_days_per_week`
- `session_duration_minutes`
- `target_weight_kg` optional
- `started_at`
- `ended_at` optional
- `status`

### `nutrition_targets`

- `id`
- `user_id`
- `effective_from`
- `estimated_bmr_kcal`
- `estimated_tdee_kcal`
- `calorie_target_kcal`
- `protein_target_g`
- `carbs_target_g`
- `fat_target_g`
- `calculation_method`
- `calculation_version`

Store historical target versions instead of overwriting old targets.

---

## 7.4 Exercise catalog

### `exercises`

May be seeded from the local catalog or represented from static package data.

Suggested fields:

- `id`
- `slug`
- `name`
- `movement_pattern`
- `primary_muscles`
- `secondary_muscles`
- `equipment`
- `difficulty`
- `asset_key`
- `attribution`
- `active`

---

## 7.5 Workout planning

### `workout_plans`

- `id`
- `user_id`
- `goal_id`
- `version`
- `template_key`
- `starts_on`
- `status`
- `created_at`

### `workout_days`

- `id`
- `plan_id`
- `name`
- `sequence`

### `workout_exercises`

- `id`
- `workout_day_id`
- `exercise_id`
- `sequence`
- `sets`
- `rep_min`
- `rep_max`
- `rest_seconds`
- `notes`

---

## 7.6 Workout logging

### `workout_sessions`

- `id`
- `user_id`
- `workout_day_id`
- `started_at`
- `completed_at`
- `duration_seconds`
- `status`

### `workout_set_logs`

- `id`
- `session_id`
- `exercise_id`
- `set_number`
- `weight_kg`
- `reps`
- `completed_at`

Optional future fields:

- reps-in-reserve;
- difficulty feedback;
- pain/discomfort flag.

Do not require these in MVP.

---

## 7.7 Food and nutrition

### `food_entries`

- `id`
- `user_id`
- `meal_type`
- `meal_name`
- `source_image_key`
- `consumed_at`
- `confirmed_at`
- `created_at`

### `food_items`

- `id`
- `food_entry_id`
- `name`
- `portion_grams`
- `calories`
- `protein_g`
- `carbs_g`
- `fat_g`
- `ai_confidence` optional

Daily totals should be queried/aggregated from confirmed food items. A cached daily summary can be added only if needed for performance.

---

## 7.8 Weight logs

### `weight_logs`

- `id`
- `user_id`
- `measured_on`
- `weight_kg`
- `source` (`manual`, `body_scan`)

A confirmed body scan may also create/update the corresponding weight-log entry.

---

## 8. Server API Boundaries

Prefer server actions for simple app-owned mutations when ergonomic, and route handlers for upload/AI endpoints or endpoints that benefit from explicit HTTP semantics.

Suggested route boundaries:

```text
POST /api/body-scans/analyze
POST /api/body-scans/confirm

POST /api/workouts/generate
POST /api/workout-sessions
POST /api/workout-sessions/:id/sets
POST /api/workout-sessions/:id/complete

POST /api/food/analyze
POST /api/food/confirm
PATCH /api/food/:id
DELETE /api/food/:id

GET  /api/progress/weekly
POST /api/progress/explain
```

All user-owned endpoints must verify ownership server-side.

---

## 9. Security and Privacy

### Authentication

- secure, HTTP-only cookies;
- CSRF protection where required by chosen auth approach;
- password hashing using a modern library;
- rate-limit login and sensitive AI endpoints.

### Uploads

- validate MIME type and extension;
- enforce file-size limits;
- generate server-side object keys;
- never trust original filename paths;
- do not serve private images from a publicly enumerable directory;
- prefer signed/private delivery if using object storage.

### Database

- PostgreSQL is private to the server/network;
- least-privilege application database user;
- automated backups;
- migrations in source control.

### AI privacy

- send only data necessary for the AI task;
- avoid including unrelated profile information in prompts;
- do not log full private images in standard application logs;
- document external AI processing in the privacy policy before public launch.

---

## 10. Observability

MVP should have structured application logs for:

- request errors;
- AI request latency/failure;
- schema-validation failures;
- upload failures;
- workout-generation failures;
- database errors.

Useful AI metadata:

- provider;
- model;
- latency;
- token/cost data if available;
- success/failure;
- schema-validation result.

Do not log sensitive image contents.

Add product analytics separately from operational logging.

---

## 11. Testing Strategy

## 11.1 Unit tests

Highest priority:

- workout template selection;
- progression rules;
- calorie calculations;
- macro calculations;
- daily energy balance;
- 7-day averages;
- incomplete-data logic;
- Zod schemas.

These should run without a browser, database, or AI provider where possible.

## 11.2 Integration tests

Cover:

- database repositories;
- auth-protected user ownership;
- body-scan confirm flow;
- food confirmation flow;
- workout-session persistence.

## 11.3 AI contract tests

Use saved sanitized fixtures and mocked provider responses to test:

- schema parsing;
- missing fields;
- malformed values;
- uncertain values;
- retry/failure handling.

Do not make the standard CI suite depend on live AI calls.

## 11.4 End-to-end tests

Critical paths:

1. onboarding → plan generated;
2. start workout → complete set → rest timer → finish workout;
3. upload meal → edit estimate → confirm meal;
4. view daily totals;
5. view weekly progress.

---

## 12. Performance Goals

The app is primarily mobile.

Targets:

- fast first render on typical mobile networks;
- avoid shipping large exercise libraries/assets to the client unnecessarily;
- lazy-load exercise illustrations;
- compress user-uploaded images before or during upload when reasonable;
- show immediate upload/progress states for AI analysis;
- cache read-heavy stable data such as exercise metadata.

AI operations are asynchronous-feeling UI interactions even if implemented with normal request/response endpoints.

---

## 13. PWA Requirements

MVP PWA should include:

- valid web app manifest;
- installable icon set;
- mobile viewport configuration;
- standalone display support;
- sensible theme/background metadata.

Offline workout logging can be considered later; it is not required for first MVP unless real-world gym connectivity becomes a problem during dogfooding.

---

## 14. Deployment Topology

Recommended initial deployment:

```text
Internet
   ↓
HTTPS ingress / reverse proxy
   ↓
Docker network
   ├── web app
   └── PostgreSQL

Persistent storage:
   ├── postgres volume
   └── uploads volume or S3-compatible store
```

Optional background job infrastructure should not be added until required.

For MVP, AI analysis can execute in normal server requests with clear loading/error states, provided request timeouts are acceptable.

If long-running jobs become a problem, add a queue later rather than pre-building one.

---

## 15. Environment Configuration

Expected environment categories:

```text
DATABASE_URL=
AUTH_SECRET=
APP_URL=

AI_PROVIDER=
AI_API_KEY=
AI_BODY_SCAN_MODEL=
AI_FOOD_MODEL=
AI_TEXT_MODEL=

UPLOAD_DRIVER=local
UPLOAD_DIR=/data/uploads
# or S3-compatible settings later

ANALYTICS_*=
LOG_LEVEL=
```

Never commit secrets.

Provide `.env.example` with placeholders.

---

## 16. Engineering Rules for Codex/Paperclip

1. Keep TypeScript strict.
2. Domain logic must live outside React components.
3. Do not call AI directly from UI components.
4. Validate all external/AI inputs with Zod.
5. Never trust client-supplied user IDs.
6. Do not store unconfirmed body/food extraction as authoritative data.
7. Do not put workout-generation rules in LLM prompts.
8. Write unit tests for domain logic before adding more features.
9. Prefer simple modules over abstractions without an immediate use case.
10. Do not introduce microservices, queues, Redis, or Kubernetes unless a demonstrated problem requires them.

---

## 17. Future Architecture Hooks

Design interfaces now, but do not implement future infrastructure unless needed.

Potential future capabilities:

- native mobile clients;
- background image-processing queue;
- wearable integrations;
- adaptive TDEE model using observed weight trends;
- trainer accounts;
- subscription billing;
- multiple AI providers;
- S3/object-storage migration;
- push notifications;
- offline workout logging.

The modular monolith should be able to support these without rewriting core domain logic.

---

## 18. Architecture Decision Summary

For MVP, use:

> **Next.js + TypeScript + PostgreSQL + Drizzle + Zod + Tailwind + a modular monolith.**

Use AI only where probabilistic interpretation is useful. Keep workout and nutrition calculations deterministic, testable, and auditable.

This is intentionally a boring architecture: easy to understand, easy for Codex to modify, and appropriate for a solo-founder MVP hosted on a personal Linux server.
