import { withCurrentUser } from '@/lib/server/api';
import { getWorkoutSession } from '@/lib/server/workouts';

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { sessionId } = await context.params;
  return withCurrentUser(async (userId) => {
    const session = await getWorkoutSession(userId, sessionId);
    return session ?? { error: 'Workout session not found' };
  });
}
