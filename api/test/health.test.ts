import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.ts';

describe('GET /health', () => {
  const app = buildApp();

  afterAll(async () => {
    await app.close();
  });

  it('responds 200 with { status: "ok" }', async () => {
    // inject(): a fake request passed straight into Fastify — no port, no network.
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });
});
