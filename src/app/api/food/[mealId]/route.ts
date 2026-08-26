import { and, eq } from 'drizzle-orm';
import { foodItems, meals } from '@/db';
import { withCurrentUser, validationError } from '@/lib/server/api';
import { z } from 'zod';
import { foodAnalysisItemSchema } from '@/lib/ai';
import { requireDatabase } from '@/lib/server/onboarding';
export async function GET(_request: Request, context: { params: Promise<{ mealId: string }> }) {
  const { mealId } = await context.params;
  return withCurrentUser(async (userId) => {
    const db = requireDatabase();
    const [meal] = await db
      .select()
      .from(meals)
      .where(and(eq(meals.id, mealId), eq(meals.userId, userId)));
    if (!meal) throw new Error('Meal not found');
    const items = await db.select().from(foodItems).where(eq(foodItems.mealId, meal.id));
    return { meal, items };
  });
}
export async function DELETE(_request: Request, context: { params: Promise<{ mealId: string }> }) {
  const { mealId } = await context.params;
  return withCurrentUser(async (userId) => {
    const result = await requireDatabase()
      .delete(meals)
      .where(and(eq(meals.id, mealId), eq(meals.userId, userId)))
      .returning({ id: meals.id });
    if (!result[0]) throw new Error('Meal not found');
    return { deleted: true, id: result[0].id };
  });
}

const editSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    items: z.array(foodAnalysisItemSchema).min(1).max(100),
  })
  .strict();
export async function PATCH(request: Request, context: { params: Promise<{ mealId: string }> }) {
  const { mealId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Invalid meal details.');
  }
  const parsed = editSchema.safeParse(body);
  if (!parsed.success) return validationError('Enter valid meal details.');
  return withCurrentUser(async (userId) => {
    const db = requireDatabase();
    const [meal] = await db
      .select()
      .from(meals)
      .where(and(eq(meals.id, mealId), eq(meals.userId, userId)));
    if (!meal) throw new Error('Meal not found');
    return db.transaction(async (tx) => {
      if (parsed.data.name)
        await tx
          .update(meals)
          .set({ name: parsed.data.name, updatedAt: new Date() })
          .where(eq(meals.id, mealId));
      await tx.delete(foodItems).where(eq(foodItems.mealId, mealId));
      await tx
        .insert(foodItems)
        .values(
          parsed.data.items.map((item) => ({
            mealId,
            name: item.name,
            servingDescription: item.estimatedPortionGrams
              ? `${Math.round(item.estimatedPortionGrams)} g`
              : '',
            portionGrams: item.estimatedPortionGrams ?? null,
            caloriesKcal: Math.round(item.calories),
            proteinG: item.proteinGrams,
            carbsG: item.carbsGrams,
            fatG: item.fatGrams,
            provenance: { source: 'user' },
          })),
        );
      return { updated: true, id: mealId };
    });
  });
}
