import { defineConfig } from 'drizzle-kit';

// drizzle-kit runs from the api/ folder; load the repo's .env if there is one.
try {
  process.loadEnvFile('../.env');
} catch {
  // no .env file — rely on the real environment
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle', // generated SQL migrations, committed to git
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
