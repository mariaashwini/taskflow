import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    // Unit tests next to the code, plus the e2e tests (decision F).
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    // Loads .env.test and refuses any database but taskflow_test.
    setupFiles: ['./test/setup-env.ts'],
  },
});
