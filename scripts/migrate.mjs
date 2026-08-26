import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required to run migrations');
}

const sql = postgres(connectionString, { max: 1, prepare: false });

try {
  await migrate(drizzle(sql), { migrationsFolder: './drizzle' });
  console.log('Database migrations applied.');
} finally {
  await sql.end();
}
