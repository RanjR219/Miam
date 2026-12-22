import { afterAll, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.ts';

describe('GET /kitchen', () => {
  const app = buildTestApp();

  afterAll(async () => {
    await app.close();
  });

  it('returns the default kitchen seeded by the migrations', async () => {
    const response = await app.inject({ method: 'GET', url: '/kitchen' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: expect.any(Number), name: 'Our kitchen' });
  });
});
