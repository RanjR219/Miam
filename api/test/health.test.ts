import { describe, expect, it } from 'vitest';
import { setupTestApp } from './helpers.ts';

describe('GET /health', () => {
  const app = setupTestApp();

  it('responds 200 when the database is reachable', async () => {
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', db: 'ok' });
  });
});
