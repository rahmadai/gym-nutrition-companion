import { describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({
  bodyScans: {},
  dailyNutritionSummaries: {},
  db: null,
  fitnessGoals: {},
  mealAnalyses: {},
  meals: {},
  nutritionTargets: {},
  onboardingStates: {},
  profiles: {},
  users: {},
  workoutPlans: {},
  workoutSessions: {},
}));

import { AccountClaimConflictError, claimAnonymousAccount } from './account-claim';

type TestStore = {
  transaction<T>(callback: (transactionStore: TestStore) => Promise<T>): Promise<T>;
  userExists(userId: string): Promise<boolean>;
  targetHasProfile(userId: string): Promise<boolean>;
  targetHasOnboarding(userId: string): Promise<boolean>;
  dailySummaryCollision(anonymousUserId: string, authenticatedUserId: string): Promise<boolean>;
  moveUserRows(anonymousUserId: string, authenticatedUserId: string): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  moved: string[];
  deleted: string[];
};

function createStore(options?: {
  targetHasProfile?: boolean;
  targetHasOnboarding?: boolean;
  dailySummaryCollision?: boolean;
}) {
  const moved: string[] = [];
  const deleted: string[] = [];
  const store: TestStore = {
    transaction: async <T>(callback: (transactionStore: TestStore) => Promise<T>) =>
      callback(store),
    userExists: vi.fn(async () => true),
    targetHasProfile: vi.fn(async () => options?.targetHasProfile ?? false),
    targetHasOnboarding: vi.fn(async () => options?.targetHasOnboarding ?? false),
    dailySummaryCollision: vi.fn(async () => options?.dailySummaryCollision ?? false),
    moveUserRows: vi.fn(async (fromUserId: string, toUserId: string) => {
      moved.push(`${fromUserId}->${toUserId}`);
    }),
    deleteUser: vi.fn(async (userId: string) => {
      deleted.push(userId);
    }),
    moved,
    deleted,
  };
  return store;
}

describe('claimAnonymousAccount', () => {
  it('moves anonymous rows and deletes the anonymous owner in one transaction', async () => {
    const store = createStore();

    await expect(claimAnonymousAccount('anon-id', 'account-id', store)).resolves.toEqual({
      anonymousUserId: 'anon-id',
      authenticatedUserId: 'account-id',
    });
    expect(store.moveUserRows).toHaveBeenCalledWith('anon-id', 'account-id');
    expect(store.deleted).toEqual(['anon-id']);
  });

  it('refuses a claim when the account already has singleton data', async () => {
    const store = createStore({ targetHasProfile: true });

    await expect(claimAnonymousAccount('anon-id', 'account-id', store)).rejects.toBeInstanceOf(
      AccountClaimConflictError,
    );
    expect(store.moveUserRows).not.toHaveBeenCalled();
    expect(store.deleteUser).not.toHaveBeenCalled();
  });

  it('refuses a claim when daily summaries would collide', async () => {
    const store = createStore({ dailySummaryCollision: true });

    await expect(claimAnonymousAccount('anon-id', 'account-id', store)).rejects.toThrow(
      'daily nutrition history',
    );
    expect(store.moveUserRows).not.toHaveBeenCalled();
  });

  it('never claims an account onto itself', async () => {
    const store = createStore();

    await expect(claimAnonymousAccount('same-id', 'same-id', store)).rejects.toBeInstanceOf(
      AccountClaimConflictError,
    );
  });
});
