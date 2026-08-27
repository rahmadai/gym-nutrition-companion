import { and, eq, sql } from 'drizzle-orm';

import {
  bodyScans,
  dailyNutritionSummaries,
  db,
  fitnessGoals,
  mealAnalyses,
  meals,
  nutritionTargets,
  onboardingStates,
  profiles,
  users,
  workoutPlans,
  workoutSessions,
} from '@/db';

type QueryDatabase = Pick<NonNullable<typeof db>, 'select' | 'update' | 'delete'>;

type ClaimTransaction = {
  transaction<T>(callback: (transaction: ClaimTransaction) => Promise<T>): Promise<T>;
  userExists(userId: string): Promise<boolean>;
  targetHasProfile(userId: string): Promise<boolean>;
  targetHasOnboarding(userId: string): Promise<boolean>;
  dailySummaryCollision(anonymousUserId: string, authenticatedUserId: string): Promise<boolean>;
  moveUserRows(anonymousUserId: string, authenticatedUserId: string): Promise<void>;
  deleteUser(userId: string): Promise<void>;
};

export class AccountClaimConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccountClaimConflictError';
  }
}

const claimStore: ClaimTransaction = {
  async transaction(callback) {
    if (!db) throw new Error('Database is not configured');
    return db.transaction(async (transaction) => callback(createTransactionStore(transaction)));
  },
  async userExists(userId) {
    if (!db) throw new Error('Database is not configured');
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId));
    return Boolean(user);
  },
  async targetHasProfile(userId) {
    if (!db) throw new Error('Database is not configured');
    const [profile] = await db
      .select({ userId: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, userId));
    return Boolean(profile);
  },
  async targetHasOnboarding(userId) {
    if (!db) throw new Error('Database is not configured');
    const [state] = await db
      .select({ userId: onboardingStates.userId })
      .from(onboardingStates)
      .where(eq(onboardingStates.userId, userId));
    return Boolean(state);
  },
  async dailySummaryCollision(anonymousUserId, authenticatedUserId) {
    if (!db) throw new Error('Database is not configured');
    const [collision] = await db
      .select({ anonymousId: dailyNutritionSummaries.id })
      .from(dailyNutritionSummaries)
      .where(
        and(
          eq(dailyNutritionSummaries.userId, anonymousUserId),
          sql`EXISTS (
            SELECT 1 FROM daily_nutrition_summaries target_summary
            WHERE target_summary.user_id = ${authenticatedUserId}
              AND target_summary.summary_date = daily_nutrition_summaries.summary_date
          )`,
        ),
      )
      .limit(1);
    return Boolean(collision);
  },
  async moveUserRows(anonymousUserId, authenticatedUserId) {
    if (!db) throw new Error('Database is not configured');
    await moveUserRows(db, anonymousUserId, authenticatedUserId);
  },
  async deleteUser(userId) {
    if (!db) throw new Error('Database is not configured');
    await db.delete(users).where(eq(users.id, userId));
  },
};

function createTransactionStore(transaction: QueryDatabase): ClaimTransaction {
  return {
    async transaction<T>(callback: (nestedTransaction: ClaimTransaction) => Promise<T>) {
      return callback(createTransactionStore(transaction));
    },
    async userExists(userId) {
      const [user] = await transaction
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId));
      return Boolean(user);
    },
    async targetHasProfile(userId) {
      const [profile] = await transaction
        .select({ userId: profiles.userId })
        .from(profiles)
        .where(eq(profiles.userId, userId));
      return Boolean(profile);
    },
    async targetHasOnboarding(userId) {
      const [state] = await transaction
        .select({ userId: onboardingStates.userId })
        .from(onboardingStates)
        .where(eq(onboardingStates.userId, userId));
      return Boolean(state);
    },
    async dailySummaryCollision(anonymousUserId, authenticatedUserId) {
      const [collision] = await transaction
        .select({ anonymousId: dailyNutritionSummaries.id })
        .from(dailyNutritionSummaries)
        .where(
          and(
            eq(dailyNutritionSummaries.userId, anonymousUserId),
            sql`EXISTS (
              SELECT 1 FROM daily_nutrition_summaries target_summary
              WHERE target_summary.user_id = ${authenticatedUserId}
                AND target_summary.summary_date = daily_nutrition_summaries.summary_date
            )`,
          ),
        )
        .limit(1);
      return Boolean(collision);
    },
    async moveUserRows(anonymousUserId, authenticatedUserId) {
      await moveUserRows(transaction, anonymousUserId, authenticatedUserId);
    },
    async deleteUser(userId) {
      await transaction.delete(users).where(eq(users.id, userId));
    },
  };
}

async function moveUserRows(
  transaction: QueryDatabase,
  anonymousUserId: string,
  authenticatedUserId: string,
) {
  const userOwnedTables = [
    profiles,
    onboardingStates,
    fitnessGoals,
    nutritionTargets,
    bodyScans,
    workoutPlans,
    workoutSessions,
    mealAnalyses,
    meals,
    dailyNutritionSummaries,
  ];

  for (const table of userOwnedTables) {
    await transaction
      .update(table)
      .set({ userId: authenticatedUserId })
      .where(eq(table.userId, anonymousUserId));
  }
}

export async function claimAnonymousAccount(
  anonymousUserId: string,
  authenticatedUserId: string,
  store: ClaimTransaction = claimStore,
) {
  if (anonymousUserId === authenticatedUserId) {
    throw new AccountClaimConflictError('The anonymous account is already signed in.');
  }

  return store.transaction(async (transaction) => {
    if (!(await transaction.userExists(anonymousUserId))) {
      throw new AccountClaimConflictError('Anonymous data is no longer available.');
    }
    if (!(await transaction.userExists(authenticatedUserId))) {
      throw new AccountClaimConflictError('The signed-in account is no longer available.');
    }
    if (await transaction.targetHasProfile(authenticatedUserId)) {
      throw new AccountClaimConflictError('Your account already has profile data.');
    }
    if (await transaction.targetHasOnboarding(authenticatedUserId)) {
      throw new AccountClaimConflictError('Your account already has onboarding data.');
    }
    if (await transaction.dailySummaryCollision(anonymousUserId, authenticatedUserId)) {
      throw new AccountClaimConflictError('Your accounts have conflicting daily nutrition history.');
    }

    await transaction.moveUserRows(anonymousUserId, authenticatedUserId);
    await transaction.deleteUser(anonymousUserId);

    return { anonymousUserId, authenticatedUserId };
  });
}
