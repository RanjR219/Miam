import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { Kitchen } from '@miam/shared';

const kitchenRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get('/kitchen', { schema: { response: { 200: Kitchen } } }, async (request) => {
    return request.kitchen;
  });
};

export default kitchenRoutes;
