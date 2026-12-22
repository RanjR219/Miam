// Load the repo's .env for local test runs. In CI there is no .env file:
// variables are set directly in the environment, so a missing file is fine.
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url));
} catch {
  // no .env file — rely on the real environment
}
