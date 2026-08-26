import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { foodItems, mealAnalyses, meals } from '@/db';
import { withCurrentUser, validationError } from '@/lib/server/api';
import { requireDatabase } from '@/lib/server/onboarding';
import { calculateFoodTotals, foodAnalysisItemSchema, type FoodAnalysisItem } from '@/lib/ai';
const inputItem = foodAnalysisItemSchema.extend({
  estimatedPortionGrams: z.number().finite().positive().max(2000).optional(),
});
const bodySchema = z
  .object({
    analysisId: z.string().uuid().optional(),
    name: z.string().trim().min(1).max(160).optional(),
    eatenAt: z.coerce.date().optional(),
    items: z.array(inputItem).min(1).max(100),
  })
  .strict();
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return validationError('Invalid meal details.');
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success)
    return validationError('Enter a meal name and at least one valid food item.');
  return withCurrentUser(async (userId) => {
    const database = requireDatabase();
    let name = parsed.data.name;
    let items = parsed.data.items as FoodAnalysisItem[];
    let imageStorageKey: string | null = null;
    let rawAnalysis: unknown = null;
    if (parsed.data.analysisId) {
      const [record] = await database
        .select()
        .from(mealAnalyses)
        .where(and(eq(mealAnalyses.id, parsed.data.analysisId), eq(mealAnalyses.userId, userId)));
      if (!record || record.status !== 'review' || !record.rawAnalysis)
        throw new Error('Meal analysis is not ready to confirm.');
      const analysis = record.rawAnalysis as { mealName?: string; items?: FoodAnalysisItem[] };
      name = name ?? analysis.mealName;
      items = items.length ? items : (analysis.items ?? []);
      imageStorageKey = record.storageKey;
      rawAnalysis = record.rawAnalysis;
    }
    if (!name || !items.length)
      return validationError('Enter a meal name and at least one food item.');
    const totals = calculateFoodTotals(items);
    const meal = await database.transaction(async (tx) => {
      const [created] = await tx
        .insert(meals)
        .values({
          userId,
          eatenAt: parsed.data.eatenAt ?? new Date(),
          name,
          imageStorageKey,
          provenance: {
            source: parsed.data.analysisId ? 'ai_estimate' : 'user',
            sourceId: parsed.data.analysisId,
            rawAnalysis,
            totals,
          },
        })
        .returning();
      await tx
        .insert(foodItems)
        .values(
          items.map((item) => ({
            mealId: created.id,
            name: item.name,
            servingDescription: item.estimatedPortionGrams
              ? `${Math.round(item.estimatedPortionGrams)} g`
              : '',
            portionGrams: item.estimatedPortionGrams ?? null,
            caloriesKcal: Math.round(item.calories),
            proteinG: item.proteinGrams,
            carbsG: item.carbsGrams,
            fatG: item.fatGrams,
            provenance: {
              source: parsed.data.analysisId ? 'ai_estimate' : 'user',
              confidence: item.confidence,
              notes: item.notes,
            },
          })),
        );
      if (parsed.data.analysisId)
        await tx
          .update(mealAnalyses)
          .set({ status: 'confirmed', updatedAt: new Date() })
          .where(eq(mealAnalyses.id, parsed.data.analysisId));
      return created;
    });
    return { meal: { ...meal, totals } };
  });
}
