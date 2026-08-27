import { redirect } from 'next/navigation';

import { HomeDashboard } from '@/components/home-dashboard';
import { SignInLanding } from '@/components/sign-in-landing';
import { getAppRouteAccess } from '@/lib/server/app-access';

export default async function HomePage() {
  const access = await getAppRouteAccess('/');
  if (access === 'sign-in') return <SignInLanding />;
  if (access === 'onboarding') redirect('/onboarding');
  return <HomeDashboard />;
}
