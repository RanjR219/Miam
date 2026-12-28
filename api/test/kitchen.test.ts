import { describe, expect, it } from 'vitest';
import { kitchen } from '../src/db/schema/index.ts';
import { setupTestApp } from './helpers.ts';

describe('GET /api/kitchen', () => {
  const app = setupTestApp();

  it('returns the default kitchen seeded by the migrations', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/kitchen' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: expect.any(Number), name: 'Our kitchen' });
  });
});

describe('kitchen isolation', () => {
  const app = setupTestApp();

  const addOtherKitchen = async () => {
    await app.ready(); // we use app.db before any inject, so load the plugins first
    const [other] = await app.db
      .insert(kitchen)
      .values({ name: 'Someone else' })
      .returning({ id: kitchen.id });
    return other!.id;
  };

  it('ignores a kitchenId sent in the query string', async () => {
    const otherId = await addOtherKitchen();

    const response = await app.inject({ method: 'GET', url: `/api/kitchen?kitchenId=${otherId}` });

    expect(response.statusCode).toBe(200);
    expect(response.json().name).toBe('Our kitchen');
  });

  it('ignores a kitchen id sent in a header', async () => {
    const otherId = await addOtherKitchen();

    const response = await app.inject({
      method: 'GET',
      url: '/api/kitchen',
      headers: { 'x-kitchen-id': String(otherId) },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().name).toBe('Our kitchen');
  });
});
