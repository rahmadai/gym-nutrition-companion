import { z } from 'zod';

import { withCurrentUser, validationError } from '@/lib/server/api';
import { startWorkoutSession } from '@/lib/server/workouts';

const startSessionSchema = z.object({ workoutDayId: z.string().uuid() }).strict();

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Send a workout day to start.');
  }
  const parsed = startSessionSchema.safeParse(body);
  if (!parsed.success) return validationError('Choose a valid workout day.');
  return withCurrentUser((userId) => startWorkoutSession(userId, parsed.data.workoutDayId));
}
