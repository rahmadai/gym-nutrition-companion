import { requireAppAccess } from '@/lib/server/app-access';
import { DailyNutrition } from '@/components/daily-nutrition';

export default async function FoodPage() {
  await requireAppAccess('/food');
  return <DailyNutrition />;
}
