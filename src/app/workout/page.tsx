import { requireAppAccess } from '@/lib/server/app-access';
import { WorkoutClient } from '@/components/workout-client';

export default async function WorkoutPage() {
  await requireAppAccess('/workout');
  return <WorkoutClient />;
}
