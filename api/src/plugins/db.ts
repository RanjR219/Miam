import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import postgres from 'postgres';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from '../db/schema/index.ts';

declare module 'fastify' {
  interface FastifyInstance {
    db: PostgresJsDatabase<typeof schema>;
  }
}

/**
 * One connection pool for the whole app, shared by every request.
 * Routes use `app.db` instead of importing a global client (dependency injection),
 * so tests can point the same code at the test database.
 */
async function dbPlugin(app: FastifyInstance) {
  // postgres.js opens connections lazily, on the first query.
  const client = postgres(app.config.DATABASE_URL, {
    max: 10,
    connect_timeout: 5,
  });

  app.decorate('db', drizzle(client, { schema }));

  app.addHook('onClose', async () => {
    await client.end({ timeout: 5 });
  });
}

export default fp(dbPlugin, { name: 'db' }); // skip Fastify's encapsulation for this one shared resource by using fp().
