import Type, { type Static } from 'typebox';

export const EnvSchema = Type.Object({
  HOST: Type.String({ default: '127.0.0.1' }),
  PORT: Type.Number({ default: 3000 }),
  DATABASE_URL: Type.String({ pattern: '^postgres(ql)?://' }),
});

export type Env = Static<typeof EnvSchema>;

// Declaration merging: tell TypeScript that @fastify/env adds a typed `config` to the app.
declare module 'fastify' {
  interface FastifyInstance {
    config: Env;
  }
}
