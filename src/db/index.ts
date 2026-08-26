import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';

import * as schema from './schema';

export * from './schema';

const connectionString = process.env.DATABASE_URL;

export const sql = connectionString ? postgres(connectionString, { max: 5, prepare: false }) : null;

export const db = sql ? drizzle(sql, { schema }) : null;

export async function checkDatabaseConnection(): Promise<
  'connected' | 'not_configured' | 'unavailable'
> {
  if (!sql) return 'not_configured';

  try {
    await sql`select 1`;
    return 'connected';
  } catch {
    return 'unavailable';
  }
}
