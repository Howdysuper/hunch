/**
 * vite.config.ts (design pages)
 * What it does: builds the design pages into dist-design, with `npm run design`.
 * Why it exists: they are for choosing a look, so they must never end up inside the app.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: false,
  plugins: [react()],
  build: { outDir: '../dist-design', emptyOutDir: true, target: 'es2022' },
});
