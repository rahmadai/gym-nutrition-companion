import { NextResponse } from 'next/server';

import { checkDatabaseConnection } from '@/db';
import { buildHealthPayload } from '@/lib/health';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const database = await checkDatabaseConnection();
  const payload = buildHealthPayload(database);

  return NextResponse.json(payload, { status: payload.status === 'ok' ? 200 : 503 });
}
