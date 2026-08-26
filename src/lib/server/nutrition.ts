import { and, desc, eq, inArray } from 'drizzle-orm';
import { dailyNutritionSummaries, foodItems, meals, nutritionTargets } from '@/db';
import {
  aggregateMeals,
  localDateFor,
  localDatesEnding,
  rollingSummary,
  type FoodItem,
  type ReportMeal,
} from '@/lib/nutrition';
import type { NutritionTarget, TrackingState } from '@/lib/nutrition';
import { requireDatabase } from './onboarding';

export function validateTimezone(value: string | null | undefined) {
  const timezone = value || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format();
  } catch {
    throw new Error('Invalid timezone');
  }
  return timezone;
}
export function validateCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('A local calendar date is required.');
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    throw new Error('A valid local calendar date is required.');
  return value;
}
async function reportData(userId: string, timezone: string, date: string) {
  const database = requireDatabase();
  const [targetRow] = await database
    .select()
    .from(nutritionTargets)
    .where(eq(nutritionTargets.userId, userId))
    .orderBy(desc(nutritionTargets.effectiveFrom))
    .limit(1);
  const target: NutritionTarget | null = targetRow
    ? {
        bmrKcal: targetRow.estimatedBmrKcal,
        tdeeKcal: targetRow.estimatedTdeeKcal,
        calorieTargetKcal: targetRow.calorieTargetKcal,
        proteinTargetG: targetRow.proteinTargetG,
        carbsTargetG: targetRow.carbsTargetG,
        fatTargetG: targetRow.fatTargetG,
        status: targetRow.safetyStatus === 'review_required' ? 'review_required' : 'ready',
        bmrSource:
          targetRow.bmrSource === 'confirmed_body_scan'
            ? 'confirmed_body_scan'
            : targetRow.bmrSource === 'mifflin-st-jeor'
              ? 'mifflin-st-jeor'
              : null,
        provenance: (targetRow.provenance as NutritionTarget['provenance']) ?? {
          source: 'calculated',
        },
      }
    : null;
  const mealRows = await database.select().from(meals).where(eq(meals.userId, userId));
  const itemRows = mealRows.length
    ? await database
        .select()
        .from(foodItems)
        .where(
          inArray(
            foodItems.mealId,
            mealRows.map((m) => m.id),
          ),
        )
    : [];
  const allItems = mealRows.map((meal) => ({
    meal,
    items: itemRows.filter((item) => item.mealId === meal.id),
  }));
  const reportMeals: ReportMeal[] = allItems.map(({ meal, items }) => ({
    id: meal.id,
    eatenAt: meal.eatenAt,
    foodItems: items.map((i) => ({
      name: i.name,
      servingDescription: i.servingDescription,
      caloriesKcal: i.caloriesKcal,
      proteinG: i.proteinG,
      carbsG: i.carbsG,
      fatG: i.fatG,
      provenance: (i.provenance as any) ?? { source: 'user' },
    })),
  }));
  const [saved] = await database
    .select()
    .from(dailyNutritionSummaries)
    .where(
      and(
        eq(dailyNutritionSummaries.userId, userId),
        eq(dailyNutritionSummaries.summaryDate, date),
      ),
    );
  return aggregateMeals(
    reportMeals,
    date,
    timezone,
    target,
    (saved?.trackingState as TrackingState) ?? 'OPEN',
  );
}

export async function getDailyMeals(userId: string, date: string, timezone: string) {
  const database = requireDatabase();
  const mealRows = await database
    .select()
    .from(meals)
    .where(eq(meals.userId, userId))
    .orderBy(desc(meals.eatenAt));
  const itemRows = mealRows.length
    ? await database
        .select()
        .from(foodItems)
        .where(
          inArray(
            foodItems.mealId,
            mealRows.map((meal) => meal.id),
          ),
        )
    : [];

  return mealRows
    .filter((meal) => localDateFor(meal.eatenAt, timezone) === date)
    .map((meal) => ({
      id: meal.id,
      eatenAt: meal.eatenAt,
      name: meal.name,
      items: itemRows
        .filter((item) => item.mealId === meal.id)
        .map(
          (item): FoodItem => ({
            name: item.name,
            servingDescription: item.servingDescription,
            caloriesKcal: item.caloriesKcal,
            proteinG: item.proteinG,
            carbsG: item.carbsG,
            fatG: item.fatG,
            provenance: (item.provenance as FoodItem['provenance']) ?? { source: 'user' },
          }),
        ),
    }));
}

export async function getDailyReport(userId: string, date: string, timezone: string) {
  return reportData(userId, timezone, date);
}
export async function setDailyComplete(userId: string, date: string, timezone: string) {
  const database = requireDatabase();
  const report = await reportData(userId, timezone, date);
  const [saved] = await database
    .insert(dailyNutritionSummaries)
    .values({
      userId,
      summaryDate: date,
      caloriesKcal: report.caloriesKcal,
      proteinG: report.proteinG,
      carbsG: report.carbsG,
      fatG: report.fatG,
      mealCount: report.mealCount,
      trackingState: 'COMPLETE',
      targetSnapshot: report.target,
    })
    .onConflictDoUpdate({
      target: [dailyNutritionSummaries.userId, dailyNutritionSummaries.summaryDate],
      set: {
        caloriesKcal: report.caloriesKcal,
        proteinG: report.proteinG,
        carbsG: report.carbsG,
        fatG: report.fatG,
        mealCount: report.mealCount,
        trackingState: 'COMPLETE',
        targetSnapshot: report.target,
        updatedAt: new Date(),
      },
    })
    .returning();
  return { ...report, trackingState: 'COMPLETE' as const, persistedAt: saved.updatedAt };
}
export async function getRollingReport(
  userId: string,
  endDate: string,
  timezone: string,
  minimumCompleteDays = 3,
) {
  const dates = localDatesEnding(endDate);
  return rollingSummary(
    await Promise.all(dates.map((date) => reportData(userId, timezone, date))),
    minimumCompleteDays,
  );
}
