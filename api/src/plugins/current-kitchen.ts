import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { asc } from 'drizzle-orm';
import { kitchen, type Kitchen } from '../db/schema/index.ts';

export type CurrentKitchen = Pick<Kitchen, 'id' | 'name'>;

declare module 'fastify' {
  interface FastifyRequest {
    /** The kitchen this request belongs to. The ONLY source of kitchen ids in routes. */
    kitchen: CurrentKitchen;
  }
}

/**
 * Kitchen isolation lives here. Every route registered in the same scope as this plugin
 * gets `request.kitchen`, and kitchen queries must filter by `request.kitchen.id` —
 * never by an id sent by the client.
 */
async function currentKitchenPlugin(app: FastifyInstance) {
  // Reserve the property on the request object up front (Fastify keeps requests fast this way).
  app.decorateRequest('kitchen', null as unknown as CurrentKitchen);

  app.addHook('onRequest', async (request) => {
    const [row] = await app.db
      .select({ id: kitchen.id, name: kitchen.name })
      .from(kitchen)
      .orderBy(asc(kitchen.id))
      .limit(1);

    if (!row) {
      throw new Error('No kitchen found. Have the migrations been run?');
    }
    request.kitchen = row;
  });
}

// fastify-plugin: the hook applies to the scope this plugin is registered in
// (see app.ts), not only inside the plugin itself.
export default fp(currentKitchenPlugin, { name: 'current-kitchen' });
