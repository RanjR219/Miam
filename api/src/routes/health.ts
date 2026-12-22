import Type from 'typebox';
import { sql } from 'drizzle-orm';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

// One schema per status code: Fastify serializes each response with its own schema.
const Healthy = Type.Object({
  status: Type.Literal('ok'),
  db: Type.Literal('ok'),
});

const Unhealthy = Type.Object({
  status: Type.Literal('unavailable'),
  db: Type.Literal('down'),
});

const healthRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    '/health',
    { schema: { response: { 200: Healthy, 503: Unhealthy } } },
    async (request, reply) => {
      try {
        await app.db.execute(sql`select 1`);
        return { status: 'ok', db: 'ok' } as const;
      } catch (err) {
        request.log.warn({ err }, 'health check: database unreachable');
        return reply.code(503).send({ status: 'unavailable', db: 'down' } as const);
      }
    },
  );
};

export default healthRoutes;
