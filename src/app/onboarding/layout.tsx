import { redirect } from 'next/navigation';

import { getAppRouteAccess } from '@/lib/server/app-access';

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const access = await getAppRouteAccess('/onboarding');
  if (access === 'sign-in') redirect('/');
  return children;
}
