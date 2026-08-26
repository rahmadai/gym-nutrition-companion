import { and, eq } from 'drizzle-orm';
import { z } from 'zod';

import { bodyScans } from '@/db';
import { BodyCompositionExtractionSchema } from '@/lib/ai';
import { withCurrentUser, validationError } from '@/lib/server/api';
import { requireDatabase, updateOnboardingState } from '@/lib/server/onboarding';

const confirmationSchema = z.object({ extractionData: BodyCompositionExtractionSchema }).strict();

export async function POST(request: Request, context: { params: Promise<{ scanId: string }> }) {
  const { scanId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Review the extracted measurements before saving.');
  }
  const parsed = confirmationSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      'One or more measurements needs attention before saving.',
      parsed.error.flatten(),
    );
  }
  return withCurrentUser(async (userId) => {
    const database = requireDatabase();
    const [scan] = await database
      .select({ id: bodyScans.id })
      .from(bodyScans)
      .where(and(eq(bodyScans.id, scanId), eq(bodyScans.userId, userId)));
    if (!scan) throw new Error('Body-composition report not found');
    await database
      .update(bodyScans)
      .set({
        confirmedData: parsed.data.extractionData,
        status: 'confirmed',
        errorMessage: null,
        updatedAt: new Date(),
      })
      .where(eq(bodyScans.id, scan.id));
    await updateOnboardingState(userId, { currentStep: 'goal', bodyScanSkipped: false });
    return { confirmed: true, nextStep: 'goal' };
  });
}
