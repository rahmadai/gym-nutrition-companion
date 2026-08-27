import { afterEach, describe, expect, it, vi } from 'vitest';

import { getAuthConfiguration, googleCallbackUrl } from './auth-config';

describe('Google auth configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('requires Google credentials and AUTH_SECRET without exposing values', () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'client-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'client-secret');
    vi.stubEnv('AUTH_SECRET', 'auth-secret');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://gym.rahmadk.xyz');

    expect(getAuthConfiguration()).toEqual({
      googleClientId: 'client-id',
      googleClientSecret: 'client-secret',
      authSecret: 'auth-secret',
      appUrl: 'https://gym.rahmadk.xyz',
    });
  });

  it('fails with a setup error when a required variable is missing', () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'client-id');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'client-secret');
    vi.stubEnv('AUTH_SECRET', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://gym.rahmadk.xyz');

    expect(() => getAuthConfiguration()).toThrow('AUTH_SECRET');
  });

  it('uses the deployed Google callback URL', () => {
    expect(googleCallbackUrl('https://gym.rahmadk.xyz')).toBe(
      'https://gym.rahmadk.xyz/api/auth/callback/google',
    );
  });
});
