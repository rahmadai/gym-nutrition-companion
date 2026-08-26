import path from 'node:path';

import { withCurrentUser, validationError } from '@/lib/server/api';
import { requireDatabase, updateOnboardingState } from '@/lib/server/onboarding';
import { storeBodyScan, UploadValidationError } from '@/lib/server/storage';
import { bodyScans } from '@/db';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('multipart/form-data')) {
    return validationError('Upload an image file or choose Skip for now.');
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return validationError('We could not read that upload. Please try again.');
  }
  const file = formData.get('file');
  if (!(file instanceof File)) return validationError('Choose a body-composition image first.');

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
    const storageKey = await storeBodyScan(bytes, file.type);
    return withCurrentUser(async (userId) => {
      const database = requireDatabase();
      const [scan] = await database
        .insert(bodyScans)
        .values({
          userId,
          storageKey,
          originalFilename: path.basename(file.name).slice(0, 255),
          mimeType: file.type,
          sizeBytes: bytes.byteLength,
          status: 'uploaded',
        })
        .returning({ id: bodyScans.id, status: bodyScans.status });
      await updateOnboardingState(userId, { currentStep: 'body_scan', bodyScanSkipped: false });
      return { scan };
    });
  } catch (error) {
    if (error instanceof UploadValidationError) return validationError(error.message);
    console.error(error);
    return validationError('We could not save that image. Please try again.');
  }
}

export async function PATCH(request: Request) {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // An empty body is valid for the skip action.
  }
  if (body && typeof body === 'object' && 'action' in body && body.action !== 'skip') {
    return validationError('Unsupported body-scan action.');
  }
  return withCurrentUser(async (userId) => {
    await updateOnboardingState(userId, { currentStep: 'goal', bodyScanSkipped: true });
    return { skipped: true, nextStep: 'goal' };
  });
}
