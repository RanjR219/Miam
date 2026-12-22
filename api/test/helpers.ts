import { buildApp } from '../src/app.ts';

export function buildTestApp() {
  return buildApp({
    env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL },
  });
}
