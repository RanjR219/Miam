import { runMigrations } from '../src/db/migrate.ts';

/**
 * Runs ONCE before the whole test run (not per file): brings the test database's schema
 * up to date, so tests always run against the current migrations.
 */
export async function setup() {
  try {
    process.loadEnvFile(new URL('../../.env', import.meta.url));
  } catch {
    // no .env file — rely on the real environment (CI)
  }

  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set (copy .env.example to .env)');
  }
  await runMigrations(url);
}
