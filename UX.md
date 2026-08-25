# Gym Companion — UX Specification

**Status:** Approved MVP direction  
**Design baseline:** Final Google Stitch direction  
**Platform:** Mobile-first responsive web app / PWA  
**Primary viewport:** ~390 px mobile width

---

## 1. UX Goal

Gym Companion should make a beginner gym user understand the next action within approximately five seconds.

The product should feel like a calm coach, not an analytics product and not a bodybuilding community.

### Primary experience hierarchy

1. **What should I do today?**
2. **Am I on track?**
3. **Why is the app recommending this?**
4. **Show me detailed metrics if I ask for them.**

---

## 2. Approved Visual Direction

The Stitch design direction is approved for MVP.

Characteristics to preserve:

- light, neutral base;
- calm teal/green primary accent;
- high-contrast readable typography;
- rounded cards;
- restrained shadows/borders;
- generous spacing;
- compact but clear stat presentation;
- simple icons;
- touch-friendly controls;
- minimal decoration;
- no aggressive bodybuilding visual language.

The exact color and typography token values exported from Stitch should become the implementation source of truth.

Do not create a second design system during implementation.

---

## 3. Product Tone

The app should sound:

- concise;
- calm;
- practical;
- supportive;
- non-judgmental;
- beginner friendly.

### Good

> You're about 15 g short of your protein target today.

> Today's intake is above target, but your weekly average is still on track.

> Keep the same weight next session and try to add one or two reps.

### Avoid

> You failed your protein target.

> Bad calorie day.

> Destroy this workout.

> No excuses.

Avoid generic motivational clichés.

---

## 4. Mobile Navigation

Persistent bottom navigation:

1. Home
2. Workout
3. Food
4. Progress

### Rules

- use icon + label;
- active tab has a clearly visible state;
- navigation remains reachable one-handed;
- do not add more primary tabs in MVP;
- profile/settings live in the top header/avatar.

---

## 5. Global Layout Rules

### Mobile

- primary viewport around 390 px;
- page content uses comfortable side padding;
- primary actions are full-width or near full-width when appropriate;
- tap targets should be at least comfortable mobile size;
- avoid tiny text inputs during workouts;
- sticky actions are acceptable when they reduce hand movement.

### Desktop

- maintain the same information hierarchy;
- constrain the main content width;
- use side-by-side cards only where it improves scanning;
- do not transform into an enterprise dashboard;
- preserve the mobile-first visual language.

---

## 6. UX Principle: Action Before Data

Do not lead with:

- BMI;
- body-fat percentage;
- skeletal muscle mass;
- BMR;
- detailed InBody graphs.

The homepage should lead with:

- today's workout;
- calories/protein status;
- meal logging;
- weekly status.

Body-composition details belong in onboarding and Progress → Body.

---

## 7. Screen: Landing / Entry

### Goal

Explain the product in one glance.

### Content

Headline:

> **Know what to do at the gym.**

Supporting copy:

> Upload your body scan, get a personalized workout plan, track your meals, and see whether you're actually progressing.

Primary CTA:

> Get Started

Secondary:

> Sign In

### UX requirements

- no dense fitness statistics;
- no aggressive physique imagery;
- communicate workout + food + progress as the three product pillars.

---

## 8. Screen: Profile Onboarding

### Goal

Collect minimum information without feeling clinical.

### Fields

- age;
- sex;
- height;
- weight;
- training experience.

### Experience cards

- New to gym — less than 6 months;
- Beginner — 6–12 months;
- Intermediate — 1+ year.

### UX requirements

- large selectable cards;
- visible step progress;
- one question/group at a time where possible;
- clear next action;
- preserve entered data when navigating backward.

---

## 9. Screen: Body Composition Upload

### Goal

Make scan upload optional and trustworthy.

Headline:

> **Add your body composition report**

Supporting text:

> We'll extract your measurements automatically. You'll confirm everything before it's saved.

Actions:

- Take Photo;
- Upload Image;
- Skip for now.

### UX requirements

- show an example report thumbnail/illustration;
- clarify that an InBody scan is not required;
- camera path should be first-class on mobile.

---

## 10. Screen: Body Scan Confirmation

### Goal

Prevent AI extraction errors from silently becoming profile data.

Example fields:

- Weight — 73.0 kg;
- Body Fat — 24.2%;
- Skeletal Muscle — 30.1 kg;
- BMI — 24.0;
- Estimated BMR — 1,620 kcal.

### UX requirements

- every field editable;
- uncertain fields visually flagged;
- clearly distinguish `Estimated BMR` from direct measurements;
- primary CTA: `Confirm Results`;
- secondary action: `Edit` if editing is not inline.

---

## 11. Screen: Goal Selection

Question:

> **What do you want to achieve?**

Cards:

### Lose Fat

Reduce body fat while maintaining muscle.

### Build Muscle

Prioritize muscle and strength gain.

### Body Recomposition

Build muscle while gradually reducing body fat.

### General Fitness

Improve strength, fitness, and consistency.

### UX requirements

- one selection;
- plain-language descriptions;
- do not ask for complex calorie details here.

---

## 12. Screen: Training Preferences

Questions:

> **How many days can you realistically train?**

Options:

- 2;
- 3;
- 4;
- 5.

Then:

> **How much time do you usually have?**

Options:

- 30 min;
- 45 min;
- 60 min;
- 75+ min.

Also collect:

- gym/equipment context;
- limitations.

Supportive line:

> Choose what you can consistently maintain, not your perfect week.

---

## 13. Screen: Plan Ready

### Goal

Create a small moment of clarity and satisfaction.

Example:

```text
YOUR PLAN

Goal
Body Recomposition

Training
3 days/week

Session
~55 minutes

Calories
~2,050 kcal/day

Protein
135 g/day
```

Primary CTA:

> View My Plan

Do not overload this screen with the full weekly program.

---

## 14. Screen: Home Dashboard — Approved Priority Screen

### Primary user question

> **What should I do today?**

### Structure

Header:

> Good morning, [Name]

Profile/avatar action in header.

### Today summary

Show compactly:

- Calories — `1,420 / 2,050 kcal`;
- Protein — `87 / 135 g`;
- Today's estimated balance — `-310 kcal`.

Use simple progress bars/indicators.

### Today's workout

This is the largest action card.

```text
TODAY'S WORKOUT

Full Body A
6 exercises · ~50 minutes

[ Start Workout ]
```

The Start Workout button must be visually obvious within five seconds.

### Food

Example:

```text
Breakfast    420 kcal
Lunch        650 kcal
Snack        350 kcal

[ + Add Meal ]
```

### This week

Show:

- average balance;
- workouts complete vs planned;
- protein target days.

CTA:

> View Progress

### Do not add

- giant body-composition widgets;
- complex graphs;
- social feed;
- streak pressure;
- achievements.

---

## 15. Screen: Workout Overview

Header:

> Full Body A

Supporting line:

> ~50 minutes · 6 exercises

Exercise cards include:

- illustration thumbnail;
- name;
- sets × rep range.

Example:

```text
Leg Press
3 × 8–12

Dumbbell Bench Press
3 × 8–12

Lat Pulldown
3 × 8–12
```

Primary sticky CTA:

> Start Workout

---

## 16. Screen: Active Workout — Approved Priority Screen

### Primary user question

> **What do I do right now?**

### Layout

Focus on one exercise.

Example:

```text
Dumbbell Bench Press

[exercise illustration]
Tap for instructions

Target
3 × 8–12 reps
Rest 90 sec

Suggested weight
20 kg

Previous session
20 kg · 12 / 12 / 11
```

### Set logging

Rows:

```text
Set 1    20 kg    11 reps    ✓
Set 2    20 kg    10 reps    ✓
Set 3    [20 kg]  [10 reps]
```

The active set must have large editable controls.

### Primary action

A full-width button:

> **Complete Set**

Do not use a tiny check icon as the only completion action.

### Beginner cue

Show a short contextual instruction:

> Stop when you feel you could still perform about 2 good repetitions. Don't push to absolute failure on this set.

### Exercise instructions

The illustration area supports:

> Tap for instructions

A bottom sheet/modal can show:

- larger illustration;
- 2–4 concise technique cues;
- common mistake warning;
- close action.

Do not create a long article.

---

## 17. Active Workout: Rest Timer State — Approved

Immediately after `Complete Set`:

1. mark the set complete;
2. scroll/focus naturally to the rest state if needed;
3. start the timer automatically.

Example:

```text
RESTING
01:24

[ Skip Rest ]
```

### UX requirements

- timer visually prominent;
- user can skip;
- user can continue viewing the exercise;
- do not block navigation completely;
- when timer reaches zero, clearly signal that the next set is ready.

Sound/vibration can be considered later; not required for initial web MVP.

---

## 18. Screen: Workout Complete

Headline:

> **Workout complete 🎉**

Summary:

- duration;
- exercises completed;
- total sets;
- exercises improved.

Example insight:

> You improved your Dumbbell Bench Press and Lat Pulldown today.

Primary CTA:

> Finish

Avoid excessive gamification.

---

## 19. Screen: Add Food

### Goal

Fastest possible path to a meal log.

Headline:

> **Add meal**

Primary:

> Take Photo

Secondary:

> Upload Photo

Tertiary:

> Add Manually

Camera/photo is the default mental model.

---

## 20. Screen: Food Analysis — Approved Priority Screen

### Primary user question

> **What did I eat, and is this estimate reasonable?**

### Layout

Top:

- uploaded meal photo;
- subtle `Analysis complete` status.

Then meal card:

```text
Chicken Rice

Calories    Protein    Carbs    Fat
720         42 g       75 g     28 g
```

Label this section as estimated where appropriate.

### Estimated components

Example:

```text
White rice       ~200 g   ✎
Fried chicken    ~120 g   ✎
Tempeh            ~60 g   ✎
Sambal            ~25 g   ✎
```

Tapping the amount/edit icon should open a very fast edit experience.

### Disclaimer

> This is an estimate based on visual analysis. Adjust portions if needed for higher accuracy.

Primary CTA:

> Add Meal

### UX requirements

- no hidden confirmation step after `Add Meal`;
- editing a portion should require few taps;
- allow deleting a false item;
- show recalculated totals immediately after edits.

---

## 21. Screen: Daily Nutrition

Header:

> Today

### Macro summary

- Calories — `1,830 / 2,050`;
- Protein — `119 / 135 g`;
- Carbs — `201 / 225 g`;
- Fat — `59 / 65 g`.

### Meal history

Show meals with calories and edit affordance.

### Energy balance

```text
Estimated expenditure   ~2,340 kcal
Food intake               1,830 kcal
Current estimated balance  -510 kcal
```

### UX requirement

Do not celebrate extreme deficits. Use neutral status presentation.

---

## 22. Screen: Weekly Progress — Approved Priority Screen

### Primary user question

> **Am I on track, and should I change anything?**

### Hero status

Headline:

> **You're on track**

Subtext:

> Your weekly progress review

### Weekly insight card

This appears before detailed metrics.

Example:

> You're progressing toward your fat-loss goal. Training consistency is excellent. Your protein intake is slightly below target, so focus on adding 10–15 g per day next week.

### 7-day energy balance

Primary summary:

> **-330 kcal/day average**

The chart must display actual Mon–Sun values around a zero baseline.

Example dataset:

- Mon: -280;
- Tue: -420;
- Wed: -190;
- Thu: -360;
- Fri: -440;
- Sat: +110;
- Sun: -730.

Deficits extend below the baseline; surplus extends above.

The average is more visually important than any individual day.

### Energy card

```text
Average intake         1,960 kcal/day
Estimated expenditure ~2,290 kcal/day
```

Do not render expenditure as a negative number.

### Supporting cards

Protein:

> 127 / 135 g average

Weight:

> 73.0 → 72.7 kg

Workouts:

> 3 / 3 completed

### Insufficient-data state

If nutrition data is incomplete:

> We need a few more complete days before we can reliably interpret your weekly nutrition trend.

Do not show `You're on track` when the system cannot support that conclusion.

---

## 23. Screen: Body Progress

This is where detailed body composition belongs.

Show trends such as:

```text
Weight
74.1 kg → 73.0 kg

Body Fat
25.0% → 24.2%

Skeletal Muscle
29.8 kg → 30.1 kg
```

### UX requirements

- emphasize trend, not precision;
- show scan dates;
- explain that body-composition readings can fluctuate;
- allow adding another scan.

---

## 24. Empty States

### No body scan

> You don't need an InBody scan to start. You can add one later.

### No workout history

> Complete your first workout and we'll start tracking your progress.

### No food today

> Add your first meal to see today's nutrition.

### Not enough weekly data

> We need a few more days before we can reliably show your weekly trend.

Empty states should provide one obvious next action.

---

## 25. Loading States

### Body scan

> Analyzing your body composition report…

### Meal photo

> Analyzing your meal…

### Workout-plan generation

> Building your plan…

### Requirements

- show progress/skeleton state immediately;
- do not leave a blank screen;
- provide retry on failure;
- preserve the uploaded image when retrying if possible.

---

## 26. Error States

Examples:

### Could not read scan

> We couldn't confidently read this report. Try a clearer photo or enter the values manually.

### Could not analyze meal

> We couldn't analyze this image. Try another photo or add the meal manually.

### Network error during workout

> Your set couldn't sync yet. Keep training — we'll retry when the connection is available.

The last behavior can be simplified for MVP if offline support is not implemented; do not falsely claim local persistence if it does not exist.

---

## 27. Component Inventory

Implementation should establish reusable components for:

- app header;
- bottom navigation;
- primary button;
- secondary button;
- text button;
- stat card;
- progress bar;
- macro progress;
- workout card;
- exercise card;
- exercise illustration frame;
- set logger row;
- numeric stepper/input;
- rest-timer card;
- meal card;
- food component row;
- AI insight card;
- body metric card;
- upload dropzone/camera action;
- uncertainty badge;
- estimate badge;
- bottom sheet/modal;
- skeleton/loading state;
- empty state;
- error state.

Use the Stitch-exported visual tokens for these components.

---

## 28. Accessibility Requirements

MVP should include:

- semantic labels;
- keyboard-accessible desktop interactions;
- visible focus states;
- sufficient text/background contrast;
- icons accompanied by labels for primary navigation;
- form errors associated with fields;
- buttons not distinguished only by color;
- charts supported by textual summaries.

Do not rely on red/green alone to represent deficit/surplus or success/problem states.

---

## 29. UX Analytics Events

Suggested events:

```text
onboarding_started
onboarding_completed
body_scan_uploaded
body_scan_confirmed
body_scan_skipped
plan_generated
workout_started
set_completed
rest_timer_skipped
workout_completed
meal_photo_uploaded
meal_estimate_edited
meal_confirmed
nutrition_viewed
weekly_progress_viewed
body_progress_viewed
```

Track outcomes, not every tap.

---

## 30. Design Freeze Rules

The current Stitch visual direction is frozen for MVP unless implementation reveals a genuine usability problem.

During development:

- do not redesign the color system;
- do not introduce new navigation;
- do not add features because there is unused space;
- do not add charts unless they answer a user question;
- do not turn body composition into the homepage;
- do not add social/gamification features;
- do not make the app feel more advanced at the expense of beginner clarity.

Changes should be driven by dogfood/user testing, not aesthetic churn.

---

## 31. MVP UX Acceptance Criteria

A successful implementation lets a beginner:

1. understand the homepage within approximately five seconds;
2. start today's workout with one obvious action;
3. log a set with minimal typing;
4. see previous workout performance;
5. understand the rest timer immediately;
6. take a meal photo and confirm/edit the estimate quickly;
7. distinguish estimated values from known values;
8. see daily intake and protein progress;
9. understand whether their weekly trend is broadly on track;
10. know one or two concrete next actions without interpreting raw fitness data.

---

## 32. Final UX Statement

> **Gym Companion should make complicated fitness information disappear into simple decisions: what to train now, what the user has eaten, and whether the overall week is moving in the right direction.**
