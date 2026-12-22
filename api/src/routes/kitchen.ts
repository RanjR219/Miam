import Type from 'typebox';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

const KitchenResponse = Type.Object({
  id: Type.Integer(),
  name: Type.String(),
});

const kitchenRoutes: FastifyPluginAsyncTypebox = async (app) => {
  app.get('/kitchen', { schema: { response: { 200: KitchenResponse } } }, async (request) => {
    return request.kitchen;
  });
};

export default kitchenRoutes;
