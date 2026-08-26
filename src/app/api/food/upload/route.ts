import path from 'node:path';
import { withCurrentUser, validationError } from '@/lib/server/api';
import { requireDatabase } from '@/lib/server/onboarding';
import { mealAnalyses } from '@/db';
import { storeMealPhoto, UploadValidationError } from '@/lib/server/storage';
import { logOperationalEvent, newCorrelationId } from '@/lib/server/observability';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const correlationId = request.headers.get('x-correlation-id') ?? newCorrelationId();
  if (!(request.headers.get('content-type') ?? '').includes('multipart/form-data'))
    return validationError('Upload an image file.');
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return validationError('We could not read that upload.');
  }
  const file = form.get('file');
  if (!(file instanceof File)) return validationError('Choose a meal image first.');
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const key = await storeMealPhoto(bytes, file.type);
    return withCurrentUser(async (userId) => {
      const [analysis] = await requireDatabase()
        .insert(mealAnalyses)
        .values({ userId, storageKey: key, mimeType: file.type, status: 'uploaded' })
        .returning({ id: mealAnalyses.id, status: mealAnalyses.status });
      logOperationalEvent('food.upload', { correlationId, success: true });
      return {
        analysis: { ...analysis, originalFilename: path.basename(file.name).slice(0, 255) },
      };
    });
  } catch (error) {
    if (error instanceof UploadValidationError) return validationError(error.message);
    logOperationalEvent('food.upload', { correlationId, success: false, failure: 'upload' });
    return validationError('We could not save that image.');
  }
}
