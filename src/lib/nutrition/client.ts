import type { DailyReport, FoodItem } from './types';

export type DailyMeal = {
  id: string;
  eatenAt: string;
  name: string;
  items: FoodItem[];
};

export type DailyNutritionData = {
  report: DailyReport;
  meals: DailyMeal[];
};

export function getBrowserTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function getBrowserLocalDate(timezone = getBrowserTimezone()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function readResponse(response: Response) {
  if (response.ok) return response.json();
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  throw new Error(body?.error || 'Nutrition data could not be loaded.');
}

export async function fetchDailyNutrition(
  date: string,
  timezone: string,
  signal?: AbortSignal,
): Promise<DailyNutritionData> {
  const query = new URLSearchParams({ date, timezone });
  const [reportResponse, mealsResponse] = await Promise.all([
    fetch(`/api/nutrition/daily?${query}`, { signal }),
    fetch(`/api/food?${query}`, { signal }),
  ]);
  const [report, mealsResult] = await Promise.all([
    readResponse(reportResponse) as Promise<DailyReport>,
    readResponse(mealsResponse) as Promise<{ meals: DailyMeal[] }>,
  ]);
  return { report, meals: mealsResult.meals };
}
