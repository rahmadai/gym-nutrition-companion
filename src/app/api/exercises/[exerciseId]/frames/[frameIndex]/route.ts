import { NextResponse } from 'next/server';

import { readExerciseFrame } from '@/lib/exercise-library/server-assets';

type RouteContext = { params: Promise<{ exerciseId: string; frameIndex: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { exerciseId, frameIndex: rawFrameIndex } = await context.params;
  const frameIndex = Number(rawFrameIndex);
  if (![1, 2, 3].includes(frameIndex)) {
    return NextResponse.json({ error: 'Frame not found' }, { status: 404 });
  }

  const result = await readExerciseFrame(exerciseId, frameIndex as 1 | 2 | 3);
  if (!result) return NextResponse.json({ error: 'Exercise frame not found' }, { status: 404 });

  return new NextResponse(result.bytes, {
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': 'image/png',
    },
  });
}
