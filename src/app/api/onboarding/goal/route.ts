import { withCurrentUser, validationError } from '@/lib/server/api';
import { saveGoal } from '@/lib/server/onboarding';
import { goalInputSchema } from '@/lib/validation';

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Choose a goal to continue.');
  }
  const parsed = goalInputSchema.safeParse(body);
  if (!parsed.success) return validationError('Choose one of the available goals.');
  return withCurrentUser(async (userId) => {
    const goal = await saveGoal(userId, parsed.data.goalType);
    return { goal, nextStep: 'training' };
  });
}
