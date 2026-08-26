import { withCurrentUser } from '@/lib/server/api';
import { getProgressionForExercise } from '@/lib/server/workouts';

type RouteContext = { params: Promise<{ sessionId: string; exerciseId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { sessionId, exerciseId } = await context.params;
  return withCurrentUser((userId) => getProgressionForExercise(userId, sessionId, exerciseId));
}
