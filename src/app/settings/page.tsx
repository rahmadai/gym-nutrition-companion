import { Settings } from 'lucide-react';

import { auth } from '@/auth';
import {
  ClaimAnonymousDataButton,
  SignInWithGoogleButton,
  SignOutButton,
} from '@/components/auth-controls';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { currentUserCookie } from '@/lib/server/current-user';
import { requireAppAccess } from '@/lib/server/app-access';
import { cookies } from 'next/headers';

export default async function SettingsPage() {
  await requireAppAccess('/settings');
  const session = await auth();
  const cookieStore = await cookies();
  const hasAnonymousBrowserData = Boolean(cookieStore.get(currentUserCookie)?.value);
  const email = session?.user?.email;
  const displayName = session?.user?.name ?? email ?? 'Google account';

  return (
    <div className="space-y-6 py-4 sm:py-8">
      <div className="flex items-center gap-3">
        <Settings className="text-primary" size={24} />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Account
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Settings</h1>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{session ? 'Your account' : 'Save your progress'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {session ? (
            <>
              <div>
                <p className="font-semibold text-foreground">{displayName}</p>
                {email ? <p className="text-sm text-muted-foreground">{email}</p> : null}
              </div>
              {hasAnonymousBrowserData ? (
                <div className="space-y-3 rounded-md bg-muted/60 p-4">
                  <div>
                    <p className="font-semibold text-foreground">Keep this browser&apos;s data</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Your anonymous workouts and meals are still separate. Claim them once to move
                      them into this account. Nothing is deleted if the claim cannot be completed.
                    </p>
                  </div>
                  <ClaimAnonymousDataButton />
                </div>
              ) : null}
              <SignOutButton />
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Sign in to keep your workouts and nutrition history available across devices.
              </p>
              <SignInWithGoogleButton />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
