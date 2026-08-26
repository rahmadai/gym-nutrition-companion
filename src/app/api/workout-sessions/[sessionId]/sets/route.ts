import { withCurrentUser, validationError } from '@/lib/server/api';
import { logWorkoutSet, workoutSetInputSchema } from '@/lib/server/workouts';

type RouteContext = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, context: RouteContext) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Send the completed set values.');
  }
  const parsed = workoutSetInputSchema.safeParse(body);
  if (!parsed.success)
    return validationError(
      'Enter the values required for this exercise type.',
      parsed.error.flatten(),
    );
  const { sessionId } = await context.params;
  return withCurrentUser((userId) => logWorkoutSet(userId, sessionId, parsed.data));
}
