/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5191, strictPort: true, host: true },
  test: { include: ['src/**/*.test.ts'], env: { TZ: 'Europe/Berlin' } },
});
