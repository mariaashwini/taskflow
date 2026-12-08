import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
// Vitest's defineConfig is Vite's, plus the `test` settings below.
import { defineConfig } from 'vitest/config';
import { API_PREFIX } from '@taskflow/shared';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Reads .env files for the dev server only. The '' prefix loads every
  // variable here, but only VITE_ ones could reach the browser, and we have none.
  const env = loadEnv(mode, import.meta.dirname, '');

  return {
    plugins: [react()],
    server: {
      // The browser only talks to Vite; /api requests are forwarded to NestJS,
      // so the app has one origin, as in production (D2), and CORS stays off.
      proxy: {
        [API_PREFIX]: {
          target: env.API_PROXY_TARGET ?? 'http://localhost:3000',
        },
      },
    },
    test: {
      // jsdom gives tests a browser-like page (document, window) inside Node.
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
    },
  };
});
