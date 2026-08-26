import { NextResponse } from 'next/server';
import { sanitizeLogValue } from './observability';

import {
  DatabaseNotConfiguredError,
  getOrCreateCurrentUser,
  setCurrentUserCookie,
} from './current-user';

export async function withCurrentUser<T>(handler: (userId: string) => Promise<T>) {
  try {
    const user = await getOrCreateCurrentUser();
    const result = await handler(user.id);
    const response = NextResponse.json(result);
    if (user.created) setCurrentUserCookie(response, user.id);
    return response;
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: 'Database is not configured. Start PostgreSQL and try again.' },
        { status: 503 },
      );
    }
    if (error instanceof Error && error.name === 'WorkoutValidationError') {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.name === 'ConflictError') {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error(JSON.stringify(sanitizeLogValue({ event: 'request.failure', error })));
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

export function validationError(message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status: 400 });
}
