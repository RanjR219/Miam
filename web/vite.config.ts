import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite reads this file when you run `vite` (dev server) or `vite build`.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
