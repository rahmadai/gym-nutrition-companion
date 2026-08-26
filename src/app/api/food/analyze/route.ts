import { and, eq } from 'drizzle-orm';
import { mealAnalyses } from '@/db';
import { analyzeFoodImage } from '@/lib/ai';
import { withCurrentUser } from '@/lib/server/api';
import { requireDatabase } from '@/lib/server/onboarding';
import { readMealPhoto } from '@/lib/server/storage';
import { newCorrelationId } from '@/lib/server/observability';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const correlationId = request.headers.get('x-correlation-id') ?? newCorrelationId();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request.' }), { status: 400 });
  }
  const id =
    typeof body === 'object' && body && 'analysisId' in body && typeof body.analysisId === 'string'
      ? body.analysisId
      : '';
  if (!id)
    return new Response(JSON.stringify({ error: 'analysisId is required.' }), { status: 400 });
  return withCurrentUser(async (userId) => {
    const db = requireDatabase();
    const [record] = await db
      .select()
      .from(mealAnalyses)
      .where(and(eq(mealAnalyses.id, id), eq(mealAnalyses.userId, userId)));
    if (!record) throw new Error('Meal analysis not found');
    if (record.status === 'confirmed') {
      const error = new Error('Confirmed meal analyses cannot be re-analyzed.');
      error.name = 'ConflictError';
      throw error;
    }
    await db
      .update(mealAnalyses)
      .set({ status: 'analyzing', errorMessage: null, updatedAt: new Date() })
      .where(
        and(
          eq(mealAnalyses.id, id),
          eq(mealAnalyses.userId, userId),
          eq(mealAnalyses.status, 'review'),
        ),
      );
    try {
      const result = await analyzeFoodImage(
        {
          data: await readMealPhoto(record.storageKey),
          mimeType: record.mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
        },
        { correlationId },
      );
      await db
        .update(mealAnalyses)
        .set({ status: 'review', rawAnalysis: result, updatedAt: new Date() })
        .where(eq(mealAnalyses.id, id));
      return { analysisId: id, status: 'review', analysis: result };
    } catch {
      await db
        .update(mealAnalyses)
        .set({
          status: 'error',
          errorMessage:
            'We could not analyze this image. Try another photo or add the meal manually.',
          updatedAt: new Date(),
        })
        .where(eq(mealAnalyses.id, id));
      throw new Error(
        'We could not analyze this image. Try another photo or add the meal manually.',
      );
    }
  });
}
