import Type from 'typebox';
import { afterAll, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.ts';

describe('error handler', () => {
  const app = buildTestApp();

  app.get('/boom', async () => {
    throw new Error('relation "secret_table" does not exist');
  });

  // A route with a schema, so we can trigger a 400 validation error on purpose.
  app.get(
    '/needs-number',
    { schema: { querystring: Type.Object({ n: Type.Number() }) } },
    async () => ({ ok: true }),
  );

  afterAll(async () => {
    await app.close();
  });

  it('responds 500 with a generic message for unexpected errors', async () => {
    const response = await app.inject({ method: 'GET', url: '/boom' });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Something went wrong',
    });
  });

  it('does not leak the original error message in the response body', async () => {
    const response = await app.inject({ method: 'GET', url: '/boom' });
    
    expect(response.body).not.toContain('secret_table');
  });

  it('keeps 4xx messages, which are meant for the client', async () => {
    const response = await app.inject({ method: 'GET', url: '/needs-number?n=abc' });

    expect(response.statusCode).toBe(400);
    // toMatchObject: check the fields we care about, ignore any others Fastify adds.
    expect(response.json()).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      message: 'querystring/n must be number',
    });
  });
});
