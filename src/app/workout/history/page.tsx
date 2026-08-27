import { WorkoutHistoryClient } from '@/components/workout-history-client';
import { requireAppAccess } from '@/lib/server/app-access';

export default async function WorkoutHistoryPage() {
  await requireAppAccess('/workout/history');
  return <WorkoutHistoryClient />;
}
