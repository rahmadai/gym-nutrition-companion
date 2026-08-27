import { eq } from 'drizzle-orm';
import type { Session } from 'next-auth';
import { redirect } from 'next/navigation';

import { auth } from '@/auth';
import { db, onboardingStates } from '@/db';
import { appRouteDecision, type AppRouteDecision } from './app-access-policy';

export { appRouteDecision } from './app-access-policy';
export type { AppRouteDecision } from './app-access-policy';

export async function getAppRouteAccess(pathname: string): Promise<AppRouteDecision> {
  let session: Session | null = null;
  try {
    session = await auth();
  } catch {
    session = null;
  }

  const sessionUserId = session?.user?.id;
  if (!sessionUserId) return appRouteDecision({ sessionUserId, pathname, onboardingCompletedAt: null });
  if (pathname === '/onboarding' || pathname.startsWith('/onboarding/')) return 'allow';

  if (!db) return 'onboarding';
  const [state] = await db
    .select({ completedAt: onboardingStates.completedAt })
    .from(onboardingStates)
    .where(eq(onboardingStates.userId, sessionUserId));

  return appRouteDecision({ sessionUserId, onboardingCompletedAt: state?.completedAt, pathname });
}

export async function requireAppAccess(pathname: string) {
  const decision = await getAppRouteAccess(pathname);
  if (decision === 'sign-in') redirect('/');
  if (decision === 'onboarding') redirect('/onboarding');
}
