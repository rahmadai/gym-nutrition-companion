import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';

import { auth } from '@/auth';
import {
  AccountClaimConflictError,
  claimAnonymousAccount,
} from '@/lib/server/account-claim';
import { currentUserCookie } from '@/lib/server/current-user';

export async function POST() {
  const session = await auth();
  const authenticatedUserId = session?.user?.id;
  if (!authenticatedUserId || !z.string().uuid().safeParse(authenticatedUserId).success) {
    return NextResponse.json({ error: 'Sign in before claiming anonymous data.' }, { status: 401 });
  }

  const cookieStore = await cookies();
  const anonymousUserId = cookieStore.get(currentUserCookie)?.value;
  if (!anonymousUserId || !z.string().uuid().safeParse(anonymousUserId).success) {
    return NextResponse.json({ error: 'No anonymous data is available in this browser.' }, { status: 404 });
  }

  try {
    await claimAnonymousAccount(anonymousUserId, authenticatedUserId);
    const response = NextResponse.json({ claimed: true });
    response.cookies.delete(currentUserCookie);
    return response;
  } catch (error) {
    if (error instanceof AccountClaimConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: 'Unable to claim anonymous data right now.' }, { status: 503 });
  }
}
