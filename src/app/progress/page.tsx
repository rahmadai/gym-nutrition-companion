import { requireAppAccess } from '@/lib/server/app-access';
import { NutritionScreenTracker } from '@/components/nutrition-screen-tracker';
import { ProgressDashboard } from '@/components/progress-dashboard';

export default async function ProgressPage() {
  await requireAppAccess('/progress');
  return (
    <>
      <NutritionScreenTracker />
      <ProgressDashboard />
    </>
  );
}
