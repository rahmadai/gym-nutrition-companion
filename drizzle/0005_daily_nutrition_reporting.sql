ALTER TABLE "daily_nutrition_summaries" ADD COLUMN IF NOT EXISTS "tracking_state" varchar(8) NOT NULL DEFAULT 'OPEN';
CREATE UNIQUE INDEX IF NOT EXISTS "daily_nutrition_summaries_user_date_idx" ON "daily_nutrition_summaries" ("user_id", "summary_date");
