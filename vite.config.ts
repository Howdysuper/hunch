/**
 * vite.config.ts
 * What it does: build settings, the offline service worker, and unit test settings.
 * Why it exists: everything the app needs is saved on the first visit, so it works with no
 * Wi-Fi. There is no server and no other download.
 */
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/*.svg', 'icons/*.png'],
      manifest: {
        name: 'Hunch: find what is broken',
        short_name: 'Hunch',
        description: 'Draw a machine, find the hidden fault, and review every check you made.',
        theme_color: '#10242C',
        background_color: '#E7ECEC',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,webmanifest}'],
        navigateFallback: '/index.html',
        clientsClaim: true, // the very first visit can already go offline
      },
    }),
  ],
  build: { target: 'es2022' },
  worker: { format: 'es' },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/builder/**', 'src/game/**', 'src/cases/**'],
    },
  },
});
