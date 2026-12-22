import { afterAll, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.ts';

describe('GET /health', () => {
  const app = buildTestApp();

  afterAll(async () => {
    await app.close();
  });

  it('responds 200 when the database is reachable', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', db: 'ok' });
  });
});
