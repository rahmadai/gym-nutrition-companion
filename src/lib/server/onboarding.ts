import { and, desc, eq } from 'drizzle-orm';

import { bodyScans, db, fitnessGoals, nutritionTargets, onboardingStates, profiles } from '@/db';
import type { BodyCompositionExtraction } from '@/lib/ai/schemas/body-composition';
import { calculateNutritionTarget } from '@/lib/nutrition/engine';
import { normalizeActivityLevel } from '@/lib/nutrition/types';
import type { GoalType, ProfileInput } from '@/lib/validation';

export const onboardingSteps = ['profile', 'body_scan', 'goal', 'training', 'ready'] as const;
export type OnboardingStep = (typeof onboardingSteps)[number];

export function requireDatabase() {
  if (!db) throw new Error('Database is not configured');
  return db;
}

export async function ensureOnboardingState(userId: string) {
  const database = requireDatabase();
  const [state] = await database
    .insert(onboardingStates)
    .values({ userId })
    .onConflictDoNothing()
    .returning();

  if (state) return state;
  const [existing] = await database
    .select()
    .from(onboardingStates)
    .where(eq(onboardingStates.userId, userId));
  if (!existing) throw new Error('Could not initialize onboarding state');
  return existing;
}

export async function updateOnboardingState(
  userId: string,
  values: Partial<{
    currentStep: OnboardingStep;
    bodyScanSkipped: boolean;
    completedAt: Date | null;
  }>,
) {
  const database = requireDatabase();
  await ensureOnboardingState(userId);
  const [state] = await database
    .update(onboardingStates)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(onboardingStates.userId, userId))
    .returning();
  return state;
}

export async function saveProfile(userId: string, input: ProfileInput) {
  const database = requireDatabase();
  const [profile] = await database
    .insert(profiles)
    .values({
      userId,
      age: input.age,
      sex: input.sex,
      heightCm: input.heightCm,
      currentWeightKg: input.currentWeightKg,
      experienceLevel: input.experienceLevel,
    })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: {
        age: input.age,
        sex: input.sex,
        heightCm: input.heightCm,
        currentWeightKg: input.currentWeightKg,
        experienceLevel: input.experienceLevel,
        updatedAt: new Date(),
      },
    })
    .returning();
  await updateOnboardingState(userId, { currentStep: 'body_scan', bodyScanSkipped: false });
  return profile;
}

export async function saveGoal(userId: string, goalType: GoalType) {
  const database = requireDatabase();
  const [activeGoal] = await database
    .select()
    .from(fitnessGoals)
    .where(and(eq(fitnessGoals.userId, userId), eq(fitnessGoals.status, 'active')))
    .orderBy(desc(fitnessGoals.createdAt))
    .limit(1);

  if (activeGoal) {
    const [goal] = await database
      .update(fitnessGoals)
      .set({ goalType, updatedAt: new Date() })
      .where(eq(fitnessGoals.id, activeGoal.id))
      .returning();
    await updateOnboardingState(userId, { currentStep: 'training' });
    return goal;
  }

  const [goal] = await database
    .insert(fitnessGoals)
    .values({
      userId,
      goalType,
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
      startedAt: new Date(),
    })
    .returning();
  await updateOnboardingState(userId, { currentStep: 'training' });
  return goal;
}

export async function saveTrainingPreferences(
  userId: string,
  input: {
    trainingDaysPerWeek: 2 | 3 | 4 | 5;
    sessionDurationMinutes: 30 | 45 | 60 | 75;
    activityLevel: 'sedentary' | 'light' | 'moderate' | 'very_active' | 'high';
    equipmentContext: string;
    limitationsText: string;
  },
) {
  const database = requireDatabase();
  const [activeGoal] = await database
    .select()
    .from(fitnessGoals)
    .where(and(eq(fitnessGoals.userId, userId), eq(fitnessGoals.status, 'active')))
    .orderBy(desc(fitnessGoals.createdAt))
    .limit(1);
  if (!activeGoal) throw new Error('Choose a goal before saving training preferences');

  const [existingProfile] = await database
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (
    !existingProfile?.age ||
    !existingProfile.sex ||
    !existingProfile.heightCm ||
    !existingProfile.currentWeightKg
  ) {
    throw new Error('Complete your profile before saving training preferences');
  }
  const [profile] = await database
    .update(profiles)
    .set({
      activityLevel: normalizeActivityLevel(input.activityLevel),
      equipmentContext: input.equipmentContext,
      limitationsText: input.limitationsText,
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, userId))
    .returning();
  const [goal] = await database
    .update(fitnessGoals)
    .set({
      trainingDaysPerWeek: input.trainingDaysPerWeek,
      sessionDurationMinutes: input.sessionDurationMinutes,
      updatedAt: new Date(),
    })
    .where(eq(fitnessGoals.id, activeGoal.id))
    .returning();
  const [scanForTarget] = await database
    .select()
    .from(bodyScans)
    .where(and(eq(bodyScans.userId, userId), eq(bodyScans.status, 'confirmed')))
    .orderBy(desc(bodyScans.updatedAt))
    .limit(1);
  const targets = calculateNutritionTarget({
    age: existingProfile.age,
    sex: existingProfile.sex as 'female' | 'male' | 'intersex' | 'prefer_not_to_say',
    heightCm: existingProfile.heightCm,
    weightKg: existingProfile.currentWeightKg,
    now: new Date(),
    activityLevel: normalizeActivityLevel(input.activityLevel),
    confirmedBodyScan: (() => {
      const data = scanForTarget?.confirmedData as BodyCompositionExtraction | null;
      return data?.contextual.bmrKcal
        ? {
            bmrKcal: data.contextual.bmrKcal,
            confirmedAt: scanForTarget.updatedAt,
            sourceId: scanForTarget.id,
          }
        : null;
    })(),
    goalType: activeGoal.goalType as
      | 'lose_fat'
      | 'build_muscle'
      | 'recomposition'
      | 'general_fitness',
  });
  await database.insert(nutritionTargets).values({
    userId,
    effectiveFrom: new Date(),
    estimatedBmrKcal: targets.bmrKcal,
    estimatedTdeeKcal: targets.tdeeKcal,
    calorieTargetKcal: targets.calorieTargetKcal,
    proteinTargetG: targets.proteinTargetG,
    carbsTargetG: targets.carbsTargetG,
    fatTargetG: targets.fatTargetG,
    calculationMethod:
      targets.bmrSource === 'confirmed_body_scan' ? 'confirmed-body-scan' : 'mifflin-st-jeor',
    calculationVersion: targets.provenance.algorithmVersion,
    bmrSource: targets.bmrSource,
    safetyStatus: targets.status,
    provenance: targets.provenance,
  });
  await updateOnboardingState(userId, { currentStep: 'ready', completedAt: new Date() });
  return { profile, goal, targets };
}

export async function getOnboardingData(userId: string) {
  const database = requireDatabase();
  const [state] = await database
    .select()
    .from(onboardingStates)
    .where(eq(onboardingStates.userId, userId));
  const [profile] = await database.select().from(profiles).where(eq(profiles.userId, userId));
  const [goal] = await database
    .select()
    .from(fitnessGoals)
    .where(and(eq(fitnessGoals.userId, userId), eq(fitnessGoals.status, 'active')))
    .orderBy(desc(fitnessGoals.createdAt))
    .limit(1);
  const [scan] = await database
    .select()
    .from(bodyScans)
    .where(eq(bodyScans.userId, userId))
    .orderBy(desc(bodyScans.createdAt))
    .limit(1);
  const [targets] = await database
    .select()
    .from(nutritionTargets)
    .where(eq(nutritionTargets.userId, userId))
    .orderBy(desc(nutritionTargets.effectiveFrom))
    .limit(1);

  return {
    state: state ?? { currentStep: 'profile', bodyScanSkipped: false, completedAt: null },
    profile: profile ?? null,
    goal: goal ?? null,
    targets: targets ?? null,
    scan: scan
      ? {
          id: scan.id,
          status: scan.status,
          mimeType: scan.mimeType,
          sizeBytes: scan.sizeBytes,
          extractionData: scan.extractionData as BodyCompositionExtraction | null,
          confirmedData: scan.confirmedData as BodyCompositionExtraction | null,
          errorMessage: scan.errorMessage,
        }
      : null,
  };
}
