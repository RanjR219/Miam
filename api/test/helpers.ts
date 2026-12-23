import { afterAll, afterEach, beforeEach } from 'vitest';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from '../src/db/schema/index.ts';
import { buildApp } from '../src/app.ts';

export function setupTestApp() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set');

  const client = postgres(url, { max: 1 });
  const db = drizzle(client, { schema });
  const app = buildApp({ env: { ...process.env, DATABASE_URL: url }, db });

  beforeEach(async () => {
    await client.unsafe('BEGIN');
  });

  afterEach(async () => {
    await client.unsafe('ROLLBACK');
  });

  afterAll(async () => {
    await app.close();
    await client.end(); // close the connection we opened
  });

  return app;
}
