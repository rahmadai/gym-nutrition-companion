import { withCurrentUser, validationError } from '@/lib/server/api';
import { saveTrainingPreferences } from '@/lib/server/onboarding';
import { trainingPreferencesSchema } from '@/lib/validation';

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Tell us when you can realistically train.');
  }
  const parsed = trainingPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      'Please choose your training days and session duration.',
      parsed.error.flatten(),
    );
  }
  return withCurrentUser(async (userId) => {
    const result = await saveTrainingPreferences(userId, parsed.data);
    return { ...result, nextStep: 'ready' };
  });
}
