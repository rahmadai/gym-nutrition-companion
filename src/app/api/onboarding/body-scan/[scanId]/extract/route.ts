import { and, eq } from 'drizzle-orm';

import { bodyScans } from '@/db';
import { extractBodyComposition, type SupportedImageMimeType } from '@/lib/ai';
import { withCurrentUser } from '@/lib/server/api';
import { requireDatabase } from '@/lib/server/onboarding';
import { readBodyScan } from '@/lib/server/storage';

export const runtime = 'nodejs';

export async function POST(_request: Request, context: { params: Promise<{ scanId: string }> }) {
  const { scanId } = await context.params;
  return withCurrentUser(async (userId) => {
    const database = requireDatabase();
    const [scan] = await database
      .select()
      .from(bodyScans)
      .where(and(eq(bodyScans.id, scanId), eq(bodyScans.userId, userId)));
    if (!scan) throw new Error('Body-composition report not found');

    await database
      .update(bodyScans)
      .set({ status: 'extracting', errorMessage: null, updatedAt: new Date() })
      .where(eq(bodyScans.id, scan.id));
    try {
      const image = await readBodyScan(scan.storageKey);
      const extractionData = await extractBodyComposition({
        data: image,
        mimeType: scan.mimeType as SupportedImageMimeType,
      });
      await database
        .update(bodyScans)
        .set({ status: 'review', extractionData, errorMessage: null, updatedAt: new Date() })
        .where(eq(bodyScans.id, scan.id));
      return { extractionData, status: 'review' };
    } catch (error) {
      console.error(error);
      await database
        .update(bodyScans)
        .set({
          status: 'error',
          errorMessage: 'We could not read that report. Please try again.',
          updatedAt: new Date(),
        })
        .where(eq(bodyScans.id, scan.id));
      throw new Error('We could not read that report. Please try again.');
    }
  });
}
