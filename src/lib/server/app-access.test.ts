import { describe, expect, it } from 'vitest';

import { appRouteDecision } from './app-access-policy';

describe('app route access', () => {
  it('shows the Google sign-in landing for an unauthenticated visitor', () => {
    expect(appRouteDecision({ sessionUserId: null, onboardingCompletedAt: null, pathname: '/' })).toBe(
      'sign-in',
    );
  });

  it('sends a signed-in user without completed onboarding to onboarding', () => {
    expect(
      appRouteDecision({
        sessionUserId: 'user-1',
        onboardingCompletedAt: null,
        pathname: '/workout',
      }),
    ).toBe('onboarding');
  });

  it('allows an incomplete user to reach onboarding itself', () => {
    expect(
      appRouteDecision({
        sessionUserId: 'user-1',
        onboardingCompletedAt: null,
        pathname: '/onboarding',
      }),
    ).toBe('allow');
  });

  it('allows a completed user to access app pages', () => {
    expect(
      appRouteDecision({
        sessionUserId: 'user-1',
        onboardingCompletedAt: new Date('2026-08-27T00:00:00.000Z'),
        pathname: '/food',
      }),
    ).toBe('allow');
  });
});
