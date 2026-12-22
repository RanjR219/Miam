import { buildApp } from './app.ts';

const app = buildApp({ logger: true });

try {
  await app.ready(); // load all plugins, so app.config is available
  await app.listen({ host: app.config.HOST, port: app.config.PORT });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
