import Type from 'typebox';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

const HealthResponse = Type.Object({
  status: Type.Literal('ok'),
});


const healthRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get('/health', { schema: { response: { 200: HealthResponse } } }, async () => {
    // `as const` keeps the type as the literal 'ok' instead of widening it to string.
    return { status: 'ok' } as const;
  });
};

export default healthRoutes;
