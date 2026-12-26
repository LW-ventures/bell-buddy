/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { APP_NAME } from './src/config.ts';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: APP_NAME,
        short_name: 'Kettlebell',
        description: 'Dein Kettlebell-Trainingsplan mit angeleitetem Training. Alle Daten bleiben auf deinem Gerät.',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0529',
        theme_color: '#0b0529',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // figure.bin and the Latin font files belong to the offline package
        globPatterns: ['**/*.{js,css,html,bin,woff2,png}'],
        globIgnores: ['**/*cyrillic*', '**/*greek*', '**/*vietnamese*'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Pages come from the network first so that updates arrive, from the package when there is none
        navigateFallback: null,
        directoryIndex: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', networkTimeoutSeconds: 4, precacheFallback: { fallbackURL: 'index.html' } },
          },
        ],
      },
    }),
  ],
  server: { port: 5191, strictPort: true, host: true },
  preview: { port: 5192, strictPort: true, host: true },
  test: { include: ['src/**/*.test.ts'], env: { TZ: 'Europe/Berlin' } },
});
