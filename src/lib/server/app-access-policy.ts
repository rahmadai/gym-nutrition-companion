export type AppRouteDecision = 'sign-in' | 'onboarding' | 'allow';

export function appRouteDecision({
  sessionUserId,
  onboardingCompletedAt,
  pathname,
}: {
  sessionUserId: string | null | undefined;
  onboardingCompletedAt: Date | null | undefined;
  pathname: string;
}): AppRouteDecision {
  if (!sessionUserId) return 'sign-in';
  if (pathname === '/onboarding' || pathname.startsWith('/onboarding/')) return 'allow';
  return onboardingCompletedAt ? 'allow' : 'onboarding';
}
