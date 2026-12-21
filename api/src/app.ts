import Fastify, { type FastifyServerOptions } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import healthRoutes from './routes/health.ts';

/**
 * App factory: creates and configures the Fastify app, but does NOT listen on a port.
 * - server.ts calls this and then listen()s.
 * - Tests call this and send requests with app.inject() (no network).
 */
export function buildApp(options: FastifyServerOptions = {}) {
  // withTypeProvider: route schemas written with TypeBox also type request/reply.
  const app = Fastify(options).withTypeProvider<TypeBoxTypeProvider>();

  app.register(healthRoutes);

  return app;
}
