import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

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

  const cookieStore = await cookies();
  const cookieUserId = cookieStore.get(currentUserCookie)?.value;

  if (cookieUserId && z.string().uuid().safeParse(cookieUserId).success) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, cookieUserId));
    if (existing[0]) return { id: existing[0].id, created: false };
  }

  const id = randomUUID();
  const [user] = await db
    .insert(users)
    .values({ email: `local-${id}@gym-companion.invalid` })
    .returning({ id: users.id });

  return { id: user.id, created: true };
}

export function setCurrentUserCookie(response: NextResponse, userId: string) {
  response.cookies.set(currentUserCookie, userId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}
