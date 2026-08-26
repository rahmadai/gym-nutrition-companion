import { withCurrentUser } from '@/lib/server/api';
import { listWorkoutSessions } from '@/lib/server/workouts';

export async function GET() {
  return withCurrentUser((userId) => listWorkoutSessions(userId));
}
