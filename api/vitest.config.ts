import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Runs once before all tests: migrates the test database.
    globalSetup: ['./test/global-setup.ts'],
    // Runs before each test file: loads ../.env into process.env.
    setupFiles: ['./test/setup.ts'],
  },
});
