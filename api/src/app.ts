import Fastify, { type FastifyServerOptions } from 'fastify';
import fastifyEnv from '@fastify/env';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import { EnvSchema } from './config.ts';
import { errorHandler } from './error-handler.ts';
import currentKitchen from './plugins/current-kitchen.ts';
import dbPlugin, { type Db } from './plugins/db.ts';
import healthRoutes from './routes/health.ts';
import kitchenRoutes from './routes/kitchen.ts';

export interface BuildAppOptions extends FastifyServerOptions {
  /** Where to read settings from. Defaults to process.env; tests pass their own. */
  env?: Record<string, unknown>;
  db?: Db;
}

/**
 * App factory: creates and configures the Fastify app, but does NOT listen on a port.
 * - server.ts calls this and then listen()s.
 * - Tests call this and send requests with app.inject() (no network).
 */
export function buildApp({ env = process.env, db, ...fastifyOptions }: BuildAppOptions = {}) {
  const app = Fastify(fastifyOptions).withTypeProvider<TypeBoxTypeProvider>();

  app.setErrorHandler(errorHandler);

  // Plugins load in registration order: config first, then the database (which reads
  // app.config.DATABASE_URL), then routes (which use app.db).
  app.register(fastifyEnv, { schema: EnvSchema, data: env });
  app.register(dbPlugin, { db });

  app.register(healthRoutes);

  // Kitchen scope (encapsulation): every route registered in here gets request.kitchen.
  // Recipes, cook log, etc. will be registered in this scope too.
  // prefix: every route in here starts with /api (e.g. /kitchen → /api/kitchen), so the
  // browser, the API, tests and production all use the same path (see the Vite proxy).
  app.register(
    async (kitchenScope) => {
      await kitchenScope.register(currentKitchen);
      await kitchenScope.register(kitchenRoutes);
    },
    { prefix: '/api' },
  );

  return app;
}
