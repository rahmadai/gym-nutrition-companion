# Gym Companion — Product Requirements Document (MVP)

**Status:** Ready for implementation  
**Product:** Gym Companion (working name)  
**Platform:** Mobile-first responsive web app / PWA  
**Primary users:** Beginner gym users  
**MVP scope:** Combined workout guidance + food/nutrition tracking + daily/weekly progress

---

## 1. Product Summary

Gym Companion is a mobile-first fitness SaaS for beginner gym users who feel unsure about what to train, how much to eat, and whether they are making progress.

The product converts body-composition data, user goals, workout history, and food intake into simple daily actions.

### Core promise

> **Know what to do at the gym, what to eat, and whether you're on track.**

The product is not intended to be a medical diagnostic tool, an advanced bodybuilding platform, or a generic AI chatbot.

---

## 2. Problem

New gym users often receive disconnected information:

- an InBody or body-composition report;
- a generic workout from a trainer;
- calorie or protein targets;
- exercise demonstrations;
- advice from social media.

The information exists, but the user still does not know what to do today.

Typical beginner questions:

- What should I train today?
- How heavy should I lift?
- How many sets and reps should I do?
- Should I lose fat, build muscle, or recomp?
- Did I eat too much today?
- Is my protein enough?
- Am I actually progressing?
- Should I change anything next week?

Existing products often separate workout tracking, food tracking, body composition, and progress interpretation. Gym Companion combines these into one loop.

---

## 3. Product Principles

### 3.1 Action before data

The default product hierarchy is:

1. What should I do today?
2. Am I on track?
3. Why is the app recommending this?
4. Show me the underlying data if I want it.

Body-composition metrics are inputs, not the product homepage.

### 3.2 Beginner first

The product should use plain language by default.

Prefer:

> Stop when you feel you could still perform about 2 good repetitions.

Instead of:

> Train at RPE 8.

### 3.3 AI interprets; deterministic software decides

AI is appropriate for:

- extracting structured values from a body-composition report image;
- identifying food and estimating portions/macros from a meal photo;
- explaining recommendations;
- summarizing weekly progress in beginner-friendly language.

Deterministic application logic should handle:

- workout template selection;
- sets, rep ranges, rest times, and progression rules;
- calorie target calculation;
- macro targets;
- estimated expenditure calculation;
- daily energy balance;
- rolling averages;
- workout history and progression.

### 3.4 Estimates must look like estimates

The UI must distinguish between:

- measured values;
- user-entered values;
- AI-estimated values;
- calculated estimates.

Examples:

- `Weight: 73.0 kg` — user-entered or body-scan value.
- `Estimated expenditure: ~2,290 kcal/day` — calculated estimate.
- `Meal estimate: ~720 kcal` — AI estimate.

### 3.5 The user stays in control

AI-extracted and AI-estimated values must be editable before they affect the user profile or daily totals.

---

## 4. Target User

### Primary persona

A beginner gym member who:

- has approximately 0–12 months of consistent training experience;
- trains 2–5 times per week;
- uses a phone at the gym;
- has limited knowledge of workout programming;
- wants to improve body composition;
- may have access to an InBody or similar body-composition report;
- wants clear instructions rather than a large analytics dashboard;
- is willing to photograph meals if logging is fast.

### Secondary persona

A returning gym user who has trained before but lacks a structured plan and wants a simple system for consistency.

---

## 5. Jobs To Be Done

### When I start going to the gym

I want the app to create a realistic plan for my goal and schedule so I do not need to design my own program.

### When I arrive at the gym

I want to open the app and immediately know what exercise to do, how many sets/reps to perform, and what I did last time.

### When I eat

I want to take a photo, quickly correct the estimate if necessary, and add the meal without manually searching a food database.

### At the end of the day

I want to know whether my intake was roughly aligned with my goal.

### At the end of the week

I want the app to tell me whether I am on track and what one or two things I should change.

---

## 6. MVP User Journey

```text
Sign up
  ↓
Profile onboarding
  ↓
Optional body-composition upload
  ↓
AI extracts data
  ↓
User confirms data
  ↓
Goal + schedule + constraints
  ↓
Plan generated
  ↓
Home dashboard
  ├── Today's Workout
  ├── Add Meal
  └── Progress

Daily loop:
Workout → Log sets → Progression history
Meals → Photo → Confirm estimate → Daily totals

Weekly loop:
Daily totals + training history + weight trend
  ↓
7-day averages
  ↓
Beginner-friendly progress interpretation
```

---

## 7. MVP Functional Scope

## 7.1 Authentication and account

The user can:

- create an account;
- sign in;
- sign out;
- persist profile and history across devices.

MVP does not require social login if email/password authentication is faster to ship.

---

## 7.2 Profile onboarding

Collect:

- age;
- sex;
- height;
- current weight;
- training experience;
- activity level;
- gym access/equipment context;
- physical limitations or restrictions.

Training experience options:

- New to gym — less than 6 months;
- Beginner — 6–12 months;
- Intermediate — 1+ year.

The MVP should remain optimized for beginner programming even if an intermediate option exists.

---

## 7.3 Body-composition report

The user can:

- take a photo;
- upload an image;
- skip this step;
- add another scan later.

Supported extracted fields where present:

- scan date;
- body weight;
- BMI;
- skeletal muscle mass;
- body fat mass;
- body fat percentage;
- basal metabolic rate;
- visceral fat level;
- waist-to-hip ratio;
- optional segmental measurements.

### Requirements

- AI output must be structured.
- Parsed values must pass schema validation.
- The user must review/edit before saving.
- Low-confidence fields should be clearly marked.
- The product must still work without a body scan.

---

## 7.4 Goal setup

Supported goals:

- Lose Fat;
- Build Muscle;
- Body Recomposition;
- General Fitness.

Collect:

- workouts per week: 2, 3, 4, or 5;
- typical session duration: 30, 45, 60, or 75+ minutes;
- equipment context;
- limitations.

The app should encourage a realistic schedule rather than an aspirational one.

---

## 7.5 Workout-plan generation

The workout engine receives:

- goal;
- training experience;
- days per week;
- session duration;
- available equipment;
- limitations;
- optional body-composition context;
- prior workout history.

The engine generates a deterministic program using approved templates and the approved exercise library.

### Beginner template guidance

Suggested starting templates:

- 2 days/week → Full Body A / Full Body B;
- 3 days/week → alternating Full Body A / Full Body B;
- 4 days/week → Upper / Lower / Upper / Lower;
- 5 days/week → only if the user explicitly chooses it; use a conservative beginner-friendly split.

The exact templates live in the workout engine, not in LLM prompts.

### Exercise source

Use the approved local exercise catalog derived from the selected workout-guide asset package. The implementation must preserve required attribution/license obligations for visual assets.

### Workout exercise fields

Each planned exercise includes:

- exercise ID;
- name;
- illustration/asset;
- primary target area;
- set count;
- minimum and maximum reps;
- rest duration;
- simple technique cue;
- optional substitution list.

---

## 7.6 Starting weight and progression

The app must not pretend it knows a safe first-session load from body composition alone.

### First exposure to an exercise

Show guidance such as:

> Choose a weight that lets you finish the set while feeling you could still perform about 2–3 good repetitions.

The user logs the actual load and repetitions.

### Later sessions

Use simple double progression.

Example:

```text
Target: 3 × 8–12

20 kg → 10 / 10 / 9 → keep load
20 kg → 12 / 11 / 10 → keep load
20 kg → 12 / 12 / 12 → suggest next load increase
```

The user can always override suggestions.

---

## 7.7 Active workout logging

The active workout experience must support:

- one exercise at a time;
- exercise illustration;
- set and rep target;
- rest target;
- previous-session performance;
- suggested load when enough history exists;
- large weight and rep inputs;
- a clear `Complete Set` button;
- automatic rest timer after completing a set;
- `Skip Rest`;
- previous/next exercise navigation;
- workout completion summary.

### Workout-complete summary

Show:

- duration;
- exercises completed;
- sets completed;
- exercises improved;
- a short contextual message.

Avoid excessive gamification in MVP.

---

## 7.8 Food-photo logging

The user can:

- take a meal photo;
- upload a meal image;
- add manually if needed.

AI returns structured estimates for:

- meal label;
- detected items;
- estimated portion per item;
- calories;
- protein;
- carbohydrates;
- fat.

### Requirements

- Always label the result as estimated.
- User can edit each food item.
- User can edit portion size.
- User can edit total macros/calories.
- User can delete false detections.
- No food entry affects totals until confirmed.

The product should optimize for speed rather than claiming laboratory-level accuracy.

---

## 7.9 Nutrition targets

The system provides daily targets for:

- calories;
- protein;
- carbohydrates;
- fat.

Protein should receive strong visual emphasis.

### Initial BMR/TDEE approach

Use a standardized deterministic calculation as the default baseline. If a validated body-scan BMR is available, store it as a reference but do not present it as exact truth.

The calorie engine should expose:

- estimated BMR;
- estimated TDEE;
- goal adjustment;
- daily calorie target.

Example:

```text
Estimated TDEE: ~2,350 kcal/day
Goal adjustment: -350 kcal/day
Daily target: ~2,000 kcal/day
```

Do not double-count workout calories on top of an activity multiplier if the selected calculation already includes normal training activity.

---

## 7.10 Daily energy balance

```text
Daily energy balance = calories consumed - estimated daily expenditure
```

Interpretation:

- negative → estimated deficit;
- positive → estimated surplus.

Example:

```text
Food intake: 1,900 kcal
Estimated expenditure: ~2,300 kcal
Estimated balance: -400 kcal
```

Never communicate an estimated expenditure as an exact measured burn.

---

## 7.11 Weekly averages

The product calculates rolling 7-day metrics including:

- average intake;
- average estimated expenditure;
- average energy balance;
- average protein;
- workouts completed vs planned;
- weight trend;
- optional body-composition trend.

### Incomplete-data rule

Do not create confident progress interpretations from obviously incomplete food logs.

If too few days contain usable nutrition data, show:

> We need a few more complete days before we can reliably interpret your weekly nutrition trend.

The implementation should expose a data-completeness state to the UI.

---

## 7.12 Weekly progress interpretation

AI receives only structured, validated weekly summary data.

It generates a short beginner-friendly explanation such as:

> You're progressing toward your fat-loss goal. Training consistency is excellent. Your protein intake is slightly below target, so focus on adding around 10–15 g per day next week.

### Rules

- Keep the recommendation concise.
- Prefer one or two actionable changes.
- Do not diagnose medical conditions.
- Do not encourage extreme deficits.
- Do not make recommendations when data is insufficient.

---

## 7.13 Body progress

The user can view historical values for:

- weight;
- body fat percentage when available;
- skeletal muscle mass when available;
- historical scans.

Show trends rather than implying that individual body-composition measurements are perfectly precise.

---

## 8. Primary Navigation

Mobile bottom navigation:

1. Home
2. Workout
3. Food
4. Progress

Profile/settings are accessed from the header/avatar.

---

## 9. Key Screens

Required MVP screens:

1. Landing / Sign in
2. Profile onboarding
3. Body-scan upload
4. Body-scan confirmation
5. Goal selection
6. Training preferences
7. Plan ready
8. Home dashboard
9. Workout overview
10. Active workout
11. Rest-timer state
12. Workout complete
13. Add food
14. Food analysis/confirmation
15. Daily nutrition
16. Weekly progress
17. Body progress
18. Profile/settings

The approved Stitch visual direction is the design source of truth for the four priority screens: Home, Active Workout, Food Analysis, and Weekly Progress.

---

## 10. Empty States

### No body scan

> You don't need an InBody scan to start. You can add one later.

### No workout history

> Complete your first workout and we'll start tracking your progress.

### No food entries

> Add your first meal to see today's nutrition.

### Insufficient weekly data

> We need a few more days before we can reliably show your weekly trend.

---

## 11. Safety and Trust Requirements

The product is for general fitness guidance, not diagnosis or treatment.

### Must do

- distinguish estimates from measured values;
- let users correct AI outputs;
- allow users to enter physical limitations;
- avoid extreme calorie recommendations;
- avoid prescribing around injuries or medical conditions;
- provide a clear disclaimer in onboarding/settings;
- avoid implying food-photo analysis is exact;
- avoid implying TDEE is measured.

### Out-of-scope situations

If the user describes conditions requiring medical or rehabilitation guidance, the app should recommend appropriate professional support instead of generating aggressive training/nutrition changes.

---

## 12. Analytics and Success Metrics

### Activation funnel

Track:

1. account created;
2. onboarding completed;
3. plan generated;
4. first workout started;
5. first workout completed;
6. first meal logged;
7. weekly progress viewed.

### Key product metrics

- onboarding completion rate;
- first-workout start rate;
- first-workout completion rate;
- food-log activation rate;
- full-loop activation rate;
- D1, D7, D14, D30 retention;
- workouts completed per active user/week;
- days with confirmed meal logs per active user/week;
- weekly progress views;
- percentage of users returning for a second training week.

### Strong MVP signal

A strong user:

- completes at least 2 workouts/week;
- logs food on at least 4 days/week;
- views weekly progress;
- returns the following week.

---

## 13. MVP Non-Goals

Do not build in MVP:

- native iOS app;
- native Android app;
- trainer marketplace;
- social feed;
- leaderboards;
- challenges;
- smartwatch integration;
- Apple Health / Health Connect;
- advanced cardio programming;
- meal recipes;
- meal delivery;
- barcode scanner;
- community features;
- trainer chat;
- arbitrary AI fitness chatbot;
- exercise-video generation;
- advanced powerlifting/bodybuilding programming;
- supplement recommendations;
- medical diagnosis;
- automatic plan changes without user visibility.

---

## 14. MVP Milestones

### M0 — Foundation

- repository;
- application scaffold;
- database;
- authentication;
- CI/checks;
- PRD, architecture, UX docs;
- approved exercise asset import plan.

### M1 — Onboarding and body data

- profile onboarding;
- body-scan upload;
- structured extraction;
- extraction confirmation;
- goal setup;
- training preferences;
- plan-ready screen.

### M2 — Workout system

- exercise catalog;
- workout templates;
- workout generation;
- workout overview;
- active workout;
- set logging;
- rest timer;
- progression engine;
- session history.

### M3 — Nutrition system

- food image upload;
- food image analysis;
- edit/confirm flow;
- daily calories/macros;
- meal history.

### M4 — Energy and progress

- estimated expenditure;
- daily energy balance;
- 7-day averages;
- nutrition completeness state;
- workout consistency;
- weight tracking;
- weekly progress screen;
- AI weekly interpretation.

### M5 — MVP hardening

- analytics;
- error states;
- security review;
- mobile/PWA polish;
- accessibility pass;
- dogfood period;
- bug fixes.

---

## 15. MVP Acceptance Criteria

The MVP is ready for initial external users when a new user can:

1. register and complete onboarding;
2. optionally upload and confirm a body-composition report;
3. receive a deterministic workout plan based on goal/schedule;
4. complete and log a workout on a phone;
5. receive progression guidance on a later session;
6. photograph a meal and correct/confirm the estimate;
7. see daily calorie and macro totals;
8. see estimated daily energy balance;
9. see a 7-day progress summary when enough data exists;
10. understand, in plain language, whether they are broadly on track.

---

## 16. Product Statement

> **For beginners who feel lost after joining a gym, Gym Companion turns body-composition data, workout performance, and everyday food into simple personalized instructions for what to train, what to eat, and whether they're making progress.**
