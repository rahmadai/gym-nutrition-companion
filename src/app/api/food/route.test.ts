import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getDailyMeals: vi.fn(),
}));

vi.mock('@/lib/server/api', () => ({
  validationError: (message: string) => Response.json({ error: message }, { status: 400 }),
  withCurrentUser: async (handler: (userId: string) => Promise<unknown>) =>
    Response.json(await handler('user-id')),
}));
vi.mock('@/lib/server/nutrition', () => ({
  getDailyMeals: mocks.getDailyMeals,
  validateCalendarDate: (value: string) => value,
  validateTimezone: (value: string | null) => value || 'UTC',
}));

import { GET } from './route';

describe('GET /api/food', () => {
  it('returns meals in the response shape consumed by the Home tab', async () => {
    mocks.getDailyMeals.mockResolvedValueOnce([]);

    const response = await GET(
      new Request('http://localhost/api/food?date=2026-08-27&timezone=UTC'),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ meals: [] });
  });
});
