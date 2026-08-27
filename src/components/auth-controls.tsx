'use client';

import { useState } from 'react';
import { signIn, signOut } from 'next-auth/react';

import { Button } from '@/components/ui/button';

export function SignInWithGoogleButton() {
  const [pending, setPending] = useState(false);

  async function handleSignIn() {
    setPending(true);
    await signIn('google', { callbackUrl: '/onboarding' });
  }

  return (
    <Button type="button" onClick={handleSignIn} disabled={pending} className="w-full">
      {pending ? 'Redirecting to Google…' : 'Sign in with Google'}
    </Button>
  );
}

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    await signOut({ callbackUrl: '/' });
  }

  return (
    <Button type="button" variant="outline" onClick={handleSignOut} disabled={pending}>
      {pending ? 'Signing out…' : 'Sign out'}
    </Button>
  );
}

export function ClaimAnonymousDataButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClaim() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/claim-anonymous', { method: 'POST' });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(body.error ?? 'Unable to claim anonymous data.');
        return;
      }
      window.location.reload();
    } catch {
      setError('Unable to claim anonymous data. Check your connection and try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" onClick={handleClaim} disabled={pending} className="w-full">
        {pending ? 'Keeping your data…' : 'Keep my anonymous data'}
      </Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
