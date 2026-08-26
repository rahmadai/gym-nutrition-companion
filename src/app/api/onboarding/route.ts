import { NextResponse } from 'next/server';

import { withCurrentUser, validationError } from '@/lib/server/api';
import { getOnboardingData, saveProfile } from '@/lib/server/onboarding';
import { profileSchema } from '@/lib/validation';

export async function GET() {
  return withCurrentUser((userId) => getOnboardingData(userId));
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Send a JSON object with the profile fields.');
  }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return validationError('Please check the highlighted profile fields.', parsed.error.flatten());
  }
  return withCurrentUser(async (userId) => {
    const profile = await saveProfile(userId, parsed.data);
    return { profile, nextStep: 'body_scan' };
  });
}
