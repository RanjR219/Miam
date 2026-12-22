import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Runs before each test file: loads ../.env into process.env.
    setupFiles: ['./test/setup.ts'],
  },
});
