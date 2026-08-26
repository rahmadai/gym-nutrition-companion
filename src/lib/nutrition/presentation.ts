import type { DailyReport, FoodItem } from './types';

export type NutritionMetricView = {
  label: string;
  current: number;
  target: number | null;
  unit: 'kcal' | 'g';
};

export type MealTotals = Pick<FoodItem, 'caloriesKcal' | 'proteinG' | 'carbsG' | 'fatG'>;

export function buildNutritionMetrics(report: DailyReport): NutritionMetricView[] {
  return [
    {
      label: 'Calories',
      current: report.caloriesKcal,
      target: report.target?.calorieTargetKcal ?? null,
      unit: 'kcal',
    },
    {
      label: 'Protein',
      current: report.proteinG,
      target: report.target?.proteinTargetG ?? null,
      unit: 'g',
    },
    {
      label: 'Carbs',
      current: report.carbsG,
      target: report.target?.carbsTargetG ?? null,
      unit: 'g',
    },
    {
      label: 'Fat',
      current: report.fatG,
      target: report.target?.fatTargetG ?? null,
      unit: 'g',
    },
  ];
}

export function mealTotals(items: readonly FoodItem[]): MealTotals {
  return items.reduce(
    (totals, item) => ({
      caloriesKcal: totals.caloriesKcal + item.caloriesKcal,
      proteinG: totals.proteinG + item.proteinG,
      carbsG: totals.carbsG + item.carbsG,
      fatG: totals.fatG + item.fatG,
    }),
    { caloriesKcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
}

export function progressPercent(current: number, target: number | null) {
  if (target === null || target <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / target) * 100)));
}

export function formatNumber(value: number) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export function formatGrams(value: number) {
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} g`;
}

export function formatBalance(value: number | null) {
  if (value === null) return 'Not available';
  const sign = value < 0 ? '−' : value > 0 ? '+' : '';
  return `${sign}${formatNumber(Math.abs(value))} kcal`;
}

export function formatDailyHeading(date: string, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: timezone,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${date}T12:00:00Z`));
}

export function formatMealTime(value: string | Date, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: timezone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function mealTypeForTime(value: string | Date, timezone: string) {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(value)),
  );
  if (hour < 11) return 'Breakfast';
  if (hour < 15) return 'Lunch';
  if (hour < 18) return 'Snack';
  return 'Dinner';
}

export function getTargetStatusMessage(report: DailyReport) {
  if (!report.target) {
    return 'Complete your nutrition setup to compare intake with your targets.';
  }
  if (report.target.status === 'review_required') {
    return 'Your nutrition targets need review. All values shown today are estimates.';
  }
  return report.trackingState === 'COMPLETE'
    ? 'This day is marked complete. Meal values remain estimates.'
    : 'This day is open. Estimates may change as you add or edit meals.';
}
