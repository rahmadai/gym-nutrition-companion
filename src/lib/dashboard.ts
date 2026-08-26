export type DailyMetric = {
  label: string;
  current: number;
  target: number;
  unit: string;
};

export const dashboardMetrics: DailyMetric[] = [
  { label: 'Calories', current: 1420, target: 2050, unit: 'kcal' },
  { label: 'Protein', current: 87, target: 135, unit: 'g' },
];

export const meals = [
  { label: 'Breakfast', calories: 420 },
  { label: 'Lunch', calories: 650 },
  { label: 'Snack', calories: 350 },
];

export function percentage(current: number, target: number) {
  return Math.min(100, Math.round((current / target) * 100));
}
