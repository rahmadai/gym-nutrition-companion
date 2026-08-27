import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { auth } from '@/auth';
import { db, users } from '@/db';

export const currentUserCookie = 'gym_companion_user_id';

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super('Database is not configured');
    this.name = 'DatabaseNotConfiguredError';
  }
}

export async function getOrCreateCurrentUser() {
  if (!db) throw new DatabaseNotConfiguredError();

  const authenticatedUserId = await getAuthenticatedUserId();
  if (authenticatedUserId) {
    return { id: authenticatedUserId, created: false, authenticated: true };
  }

  const cookieStore = await cookies();
  const cookieUserId = cookieStore.get(currentUserCookie)?.value;

  if (cookieUserId && z.string().uuid().safeParse(cookieUserId).success) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, cookieUserId));
    if (existing[0]) return { id: existing[0].id, created: false, authenticated: false };
  }

  const id = randomUUID();
  const [user] = await db
    .insert(users)
    .values({ email: `local-${id}@gym-companion.invalid` })
    .returning({ id: users.id });

  return { id: user.id, created: true, authenticated: false };
}

async function getAuthenticatedUserId() {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    return userId && z.string().uuid().safeParse(userId).success ? userId : null;
  } catch {
    return null;
  }
}

function shouldUseSecureCookie() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      const protocol = new URL(appUrl).protocol;
      if (protocol === 'http:') return false;
      if (protocol === 'https:') return true;
    } catch {
      // Keep the production default for invalid configuration.
    }
  }

  return process.env.NODE_ENV === 'production';
}

export function setCurrentUserCookie(response: NextResponse, userId: string) {
  response.cookies.set(currentUserCookie, userId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}
