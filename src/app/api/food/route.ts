import { desc, eq } from 'drizzle-orm';
import { foodItems, meals } from '@/db';
import { withCurrentUser } from '@/lib/server/api';
import { requireDatabase } from '@/lib/server/onboarding';
export async function GET() {
  return withCurrentUser(async (userId) => {
    const db = requireDatabase();
    const entries = await db
      .select()
      .from(meals)
      .where(eq(meals.userId, userId))
      .orderBy(desc(meals.eatenAt));
    const items = entries.length
      ? await db.select().from(foodItems).where(eq(foodItems.mealId, entries[0].id))
      : [];
    return { meals: entries, latestItems: items };
  });
}
