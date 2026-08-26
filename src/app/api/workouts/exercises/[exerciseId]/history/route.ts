import { withCurrentUser } from '@/lib/server/api';
import { getExerciseHistory } from '@/lib/server/workouts';

type RouteContext = { params: Promise<{ exerciseId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { exerciseId } = await context.params;
  return withCurrentUser((userId) => getExerciseHistory(userId, exerciseId));
}
