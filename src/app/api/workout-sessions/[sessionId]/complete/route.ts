import { withCurrentUser } from '@/lib/server/api';
import { completeWorkoutSession } from '@/lib/server/workouts';

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const { sessionId } = await context.params;
  return withCurrentUser((userId) => completeWorkoutSession(userId, sessionId));
}
