import { buildApp } from './app.ts';

// The only file that opens a port. Host and port move to .env in step 4.
const app = buildApp({ logger: true });

try {
  await app.listen({ host: '127.0.0.1', port: 3000 });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
