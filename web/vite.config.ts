/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite reads this file when you run `vite` (dev server) or `vite build`.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Reverse proxy: the page calls /api/... on its own origin (no CORS), and the Vite
    // dev server forwards the request, path unchanged, to the API on this machine.
    proxy: {
      '/api': 'http://127.0.0.1:3000',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
  },
});
