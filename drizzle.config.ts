import 'dotenv/config';
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      'postgresql://gym_companion:gym_companion@localhost:5432/gym_companion',
  },
  strict: true,
  verbose: true,
} satisfies Config;
