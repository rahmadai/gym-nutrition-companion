import type { NextResponse } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({ db: null, users: {} }));
vi.mock('@/auth', () => ({ auth: vi.fn(async () => null) }));

import { currentUserCookie, setCurrentUserCookie } from './current-user';
describe('setCurrentUserCookie', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('does not mark the cookie Secure for an HTTP public app URL', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://tailscale-host:3000');
    const set = vi.fn();
    const response = { cookies: { set } } as unknown as NextResponse;

    setCurrentUserCookie(response, 'user-id');

    expect(set).toHaveBeenCalledWith(
      currentUserCookie,
      'user-id',
      expect.objectContaining({ secure: false }),
    );
  });

  it('marks the cookie Secure for an HTTPS public app URL', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://gym.example.com');
    const set = vi.fn();
    const response = { cookies: { set } } as unknown as NextResponse;

    setCurrentUserCookie(response, 'user-id');

    expect(set).toHaveBeenCalledWith(
      currentUserCookie,
      'user-id',
      expect.objectContaining({ secure: true }),
    );
  });
});
