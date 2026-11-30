/**
 * Runs before every test file (vitest setupFiles).
 *
 * Locally, the test settings come from `.env.test`; in CI the workflow sets
 * real environment variables instead, and the file doesn't exist. Real
 * environment variables are never overwritten.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

// The same rule as main.ts: all times in UTC.
process.env.TZ = 'UTC';

const envTestPath = resolve(import.meta.dirname, '../.env.test');
if (existsSync(envTestPath)) {
  process.loadEnvFile(envTestPath);
}

// Safety net: the app also reads `.env`, so without this check a missing
// `.env.test` would quietly point the tests at the development database.
if (
  process.env.NODE_ENV !== 'test' ||
  process.env.DB_NAME !== 'taskflow_test'
) {
  throw new Error(
    'Tests must run against the test database: set NODE_ENV=test and ' +
      'DB_NAME=taskflow_test (locally in taskflow-backend/.env.test).',
  );
}
