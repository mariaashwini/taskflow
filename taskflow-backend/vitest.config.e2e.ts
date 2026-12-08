import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    // Loads .env.test and refuses any database but taskflow_test.
    setupFiles: ['./test/setup-env.ts'],
  },
});
