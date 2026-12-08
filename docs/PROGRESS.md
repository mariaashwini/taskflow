# TaskFlow progress

Where the work stands, for the next session. Update it at the end of each session or sub-step.
Decisions live in `CLAUDE.md` ("Implementation decisions (M0)"). This file records status and next steps.

_Last updated: 7 December 2026_

## Current position

- **Milestone:** M0, Project Initialization. Branch `m0-foundation`.
- **Step:** 7 of 7, Review (step 6, CI, complete: first run green).
- **Sub-step:** pull request #1 open; "Done when" checklist passed (7 December 2026). Part 2 (file walk-through) done: 2a–2e reviewed. Next: Maria merges #1 on GitHub.
- **Git:** `m0-foundation` pushed to GitHub (`origin`), tracking `origin/m0-foundation`. CI runs on every push.
  Pull request **#1** `m0-foundation` → `main`, opened 7 December 2026; CI green. Not merged: merge only after the review.
  The sub-branches `m0-e2e`, `m0-eslint`, `m0-format`, `m0-frontend`, `m0-frontend-app` and the worktree `.claude/worktrees/m0-eslint` are fully contained in `m0-foundation`; deleting them is pending Maria's OK.

## Step 4 (Backend): status

| Sub-step | Status |
| --- | --- |
| NestJS generator and cleanup (decisions G, H) | Done |
| Configuration validation | Done, verified |
| Database module and migration scripts | Done, verified (migration scripts not run) |
| `app.setup.ts`: request ID, helmet, `Cache-Control`, `/api` prefix | Done, verified |
| Health check `GET /api/health` | Done, verified |
| Global exception filter | Done, verified |
| Global validation pipe | Done, verified |
| Logging: `redact()` and interceptor | Done, verified, committed (`0b46dbe`) |
| ESLint with the TypeORM import rule; `lint` and `typecheck` scripts | Done, verified |
| Test setup and health e2e test (`taskflow_test`, `.env.test`) | Done, verified |

### What has been verified

- **Configuration:** with no `.env`, the backend refuses to start and names all nine variables. Exit code 1; no values are printed. With a valid `.env`, it starts.
- **Database:** connects to the local MariaDB 11.4 on port 3307. Nothing in the database has been changed; no tables, no migrations.
- **Health:**
  - `200 {"status":"ok","database":"up"}`.
  - With MariaDB stopped: `503 {"status":"error","database":"down"}`, answered within 0.02 s.
  - After MariaDB restarts, it's up again without restarting the backend.
- **Headers on every response, errors included:**
  - `Content-Security-Policy` with `frame-ancestors 'none'`
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: no-referrer`
  - `Cache-Control: no-store`
  - No `Strict-Transport-Security` locally, and no `X-Powered-By`.
- **Unknown routes:**
  - Inside and outside `/api`, they return `404 {"error":{"code":"NOT_FOUND","message":"Not found.","requestId":"…"}}`.
  - No stack trace, path or query string appears in the response or the log.
  - Each response has its own request ID.
- **Validation pipe:** tested with a throwaway script, because no endpoint accepts input yet.
  - Unknown fields are rejected.
  - Each field gets one entry; nested fields are written as `address.city`.
  - Submitted values are never echoed.
  - The filter answers `400 VALIDATION_FAILED` with `fields` and the request ID.
- **Logging:**
  - `redact()` (throwaway script): all ten keys in any letter case and at any depth, arrays, a circular object (`[Circular]`), a shared object, the original unchanged.
  - `/api/health?token=abc123` gives one request line with `route: '/api/health'`, status, duration and request ID; `abc123` is nowhere in the log.
  - Unknown routes get no request line (the accepted limitation below).
  - `LOG_LEVEL=warn`: no request lines. `NODE_ENV=production`: one JSON object per line, the request fields as real JSON fields.
  - Invalid config (`LOG_LEVEL=bogus`) still fails at start-up and names the variable, without its value (`bufferLogs` hides nothing).

- **ESLint:** `recommendedTypeChecked` (type-aware) plus `no-restricted-imports`; the existing code passes with no changes. Temporary files proved the rule: `typeorm`, `@nestjs/typeorm` and a `typeorm/…` subpath are rejected in a service; they are allowed in `src/database/`, `*.repository.ts`, `*.entity.ts` and `test/`. Root `lint` and `typecheck` pass.
  - Type-aware linting cannot check text piped through `--stdin` for a file that does not exist ("not found by the project service"), so rule checks need real files.

- **Tests:** `test/health.e2e-spec.ts`, 5 tests against `taskflow_test`: health 200 and body; security headers and no `X-Powered-By`; 404 inside and outside `/api`; 500 `INTERNAL_ERROR` via a controller defined only in the test (the error text reaches the server log, never the client). Root `npm test` and `test:e2e` pass.
  - Decision B holds: dependency injection works under Vitest without SWC.
  - `test/setup-env.ts` loads `.env.test` and stops every test unless `NODE_ENV=test` and `DB_NAME=taskflow_test` (verified: with no `.env.test`, nothing connects).
  - Supertest's `App` type is imported as `supertest/types.js` (`nodenext` needs the extension).

### Formatting (resolved)

- Backend fixed (30 November 2026): `prettier --write taskflow-backend/src` with the default 80-character width. Checked: only whitespace, line breaks, trailing commas and one type-member `;` changed.
- `CLAUDE.md` formatted (`b703c9d`, 3 December 2026); root `format:check` passes.
- Three backend JSON files once failed `format:check` only because their copies on disk had CRLF line endings. Git stores them with LF (`.gitattributes`), so commits and CI were never affected; Prettier rewrote the disk copies.

### Not yet tested

- Database-error logging (a failing query). No route runs a query that can fail yet; first chance in M1.
- Whether TypeORM's command-line program loads the ES-module `dist/database/data-source.js`. The first real test is in M1, because every migration command touches the database (even `migration:show` creates the `migrations` table).

## Logging sub-step: agreed design

**Answers already given:**

1. **Log format:** readable text in development; one JSON object per line in production, using NestJS's built-in `ConsoleLogger` `json` option.
2. **TypeORM logging:** change to `['warn', 'migration']` in `src/database/data-source-options.ts`. With `'error'`, TypeORM prints failed SQL with its parameter values, bypassing `redact()`. Failed queries still reach the filter, which logs only the driver code.

**Changes, in order** (explain each in 2–4 lines before making it):

1. `src/common/logging/redact.ts` (new):
   - Replaces the values of the architecture's ten keys with `[REDACTED]`, at any depth and in any letter case. The keys are `password`, `newPassword`, `token`, `csrfToken`, `tokenHash`, `passwordHash`, `authorization`, `cookie`, `set-cookie` and `x-csrf-token`.
   - Safe with circular objects; returns a copy.
2. `src/common/interceptors/logging.interceptor.ts` (new):
   - Writes one entry per request when the response **finishes**, so the status is final.
   - The entry holds the method, route pattern (`req.route.path`), status, duration and request ID.
   - Never the raw URL, query string, body or headers. Passed through `redact()`.
3. `src/common/filters/all-exceptions.filter.ts`: its log calls become structured entries through `redact()`.
4. `src/app.setup.ts`: `app.useLogger(new ConsoleLogger({ logLevels, json }))`. The levels come from `LOG_LEVEL`; `json` is on only in production.
5. `src/main.ts`: `NestFactory.create(AppModule, { bufferLogs: true })`, so start-up lines use that logger.
6. `src/app.module.ts`: register the interceptor with `APP_INTERCEPTOR`.
7. `src/database/data-source-options.ts`: `logging: ['warn', 'migration']`.

**How to check:**
- Start the app and call `/api/health?token=abc123` and an unknown route with `curl.exe`.
- Expect one request line for the health call, with the route pattern and no query.
- Expect `abc123` nowhere in the log.
- Start it again with `LOG_LEVEL=warn` and confirm the request lines disappear.
- Test `redact()` with a throwaway scratchpad script.

## Notes for the step 4 review

- **The interceptor's limitation (accepted, following the architecture):** NestJS runs interceptors only for requests that reach a route. Unknown routes (404s from the filter or the non-`/api` catch-all) get no request line. From M2, neither will requests stopped by guards (401, 403). Server errors are still logged by the filter. The alternative, a logging middleware, sees every request but departs from the documented design.
- **Request ID fallback:** if a request ever lacked an ID, the non-`/api` catch-all would use `'unknown'`, while the filter creates a fresh random ID. It can't happen in practice, because the request-ID middleware runs first.
- **UTC log timestamps (`src/common/logging/app-logger.ts`, approved 26 November 2026):** NestJS's `ConsoleLogger` creates its date formatter when imported, before `main.ts` sets `TZ=UTC`, so text-mode logs showed local time. `AppLogger` extends `ConsoleLogger` and only overrides `getTimestamp()` to return ISO 8601 UTC (`2026-11-26T15:06:12.162Z`). Verified. Production JSON timestamps (numbers) are unchanged.
- **Field messages:** validation messages are class-validator's built-in English texts until M2 adds our own in `@taskflow/shared` (`messages.ts`).
- **Slow first start:** the backend can take about 25 seconds to start the first time after a pause, probably because Windows scans `node_modules`. It isn't a bug. One earlier check run also wrote no app log, and the cause is unknown; it hasn't happened again.

## Working notes for this machine

- Before working: run `nvm use 26.13.1` (as Administrator) and confirm `node --version` prints v26.13.1. **WampServer must be running** for MariaDB on port 3307.
- For a "database down" check: WampServer icon → **MariaDB → Service administration → Stop Service**, then **Start/Resume Service**. Only MariaDB; data is not affected.
- `taskflow-backend/.env` exists (ignored by Git). `.env.test` exists too (ignored by Git): `NODE_ENV=test`, `DB_NAME=taskflow_test`, `LOG_LEVEL=warn`. Tests need WampServer running.

## Step 5 (Frontend): status

| Sub-step | Status |
| --- | --- |
| Vite generator (`create-vite` 9.4.0, `--template react-ts --eslint`) and cleanup | Done, verified |
| Ant Design, Redux store with `baseApi`, router, `/api` proxy, status page | Done, verified |
| Test setup and one component test | Done, verified |

- The `--eslint` flag gives ESLint instead of Oxlint and TypeScript `~6.0.3` (decision A, TS ~6.0). Kept the generator's `@eslint/js`, `globals` and `@types/node` (approved 30 November 2026), added `eslint-config-prettier`.
- Lint is type-aware like the backend (`recommendedTypeChecked` with `projectService`), plus the template's React-hooks and React-refresh rules. `strict: true` is written out in `tsconfig.app.json` and `tsconfig.node.json`.
- No `src/vite-env.d.ts`: this template gets Vite's types from `"types": ["vite/client"]` in `tsconfig.app.json`.
- Verified: root `lint`, `typecheck` and `build` pass for all projects; `npm run dev -w taskflow-frontend` serves the page (200, title `TaskFlow`).

- **Part 2:** `antd` 6.7.2, `@reduxjs/toolkit` 2.16, `react-redux` 9.3, `react-router` 8.5 (`RouterProvider` from `react-router/dom`). Proxy target from `API_PROXY_TARGET` (`.env.example`, default `http://localhost:3000`); `makeStore()` for tests; routes written without JSX so `router.tsx` passes the React-refresh rule.
  - Verified through `localhost:5173`: `/api/health` 200 `{"status":"ok","database":"up"}` with the security headers and no CORS headers; unknown `/api` route gives the JSON 404; page 200 with title `TaskFlow`. Built `dist/` contains neither `API_PROXY_TARGET` nor `localhost:3000`.
  - Vite warns the bundle is 760 kB (above its 500 kB hint), from Ant Design. Only a warning; code splitting is not M0 work.

- **Part 3 (tests):** `vitest` 5.1.1 (exact, decision C), `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`; scripts `test`, `test:watch`. Test settings live in `vite.config.ts` (`defineConfig` from `vitest/config`). No `test:cov` in the frontend (the plan lists coverage only for the backend).
  - `src/features/status/StatusPage.test.tsx`, 3 tests with `fetch` faked: 200 → "API reachable"; 503 → "API reachable, but the database is down"; network failure → "API not reachable". No backend needed.
  - `src/test/setup.ts`: jest-dom matchers; `afterEach(cleanup)`, because Vitest globals are off.
  - **Problem found (fix approved 1 December 2026):** RTK Query builds a `Request` from `/api/health`. Node's `Request` ignores jsdom's page address and throws "Failed to parse URL". `setup.ts` swaps in a test-only `Request` that completes relative URLs from `window.location`, as a browser does. App code is unchanged.
  - Verified: a deliberately wrong expected text makes the test fail. Root `lint`, `typecheck`, `build`, `format:check` and `npm test` pass (backend 5, frontend 3).

## Step 6 (CI): status

| Sub-step | Status |
| --- | --- |
| Clean-up: `CLAUDE.md` committed and formatted, `.claude/worktrees/` ignored | Done, verified |
| `.github/workflows/ci.yml` | Done, verified |
| Push and a green run | Done: run 47054103949 on `f12745c` (3 December 2026), all steps passed |

- Runs on every push and every pull request (push too, so CI is green before the pull request in step 7). Read-only permissions; `TZ=UTC`.
- MariaDB 11.4 as a service container with a throwaway database user; a step sets time zone `+00:00` and `utf8mb4` / `utf8mb4_uca1400_ai_ci` and prints them, because service containers can't take server start-up options.
- Order: `npm ci`, build `taskflow-shared` (both apps import its `dist/`), `format:check`, `lint`, `typecheck`, `test`, `build`. The test step sets the nine backend variables (`DB_PORT=3306` inside CI).
- Not in M0: schema drift check and the three-time-zone date tests (M1).

## Step 7 (Review): status

| Sub-step | Status |
| --- | --- |
| Pull request #1 opened, CI green | Done |
| Part 1: the plan's "Done when" checklist | Done, all items pass (7 December 2026) |
| Part 2: walk through the files (root, shared, backend, frontend, CI) | Done (7 December 2026) |
| `main` protected on GitHub (plan: pull requests only, CI passing) | Done (7 December 2026) |
| Merge #1 | **Next** (Maria, on GitHub) |

**"Done when" results (7 December 2026):**

- Fresh clone (from GitHub, in a scratchpad folder) installs with one `npm install`; `package-lock.json` unchanged.
- Instead of `db:up`: the backend connects to the local MariaDB 11.4.9 (port 3307); `/api/health` 200 `ok` / `up`.
- MariaDB stopped: 503 `{"status":"error","database":"down"}` in 0.03 s, directly and through the Vite proxy; the page showed "API reachable, but the database is down" (seen by Maria). After the restart: `up` again with no backend restart.
- Without `DB_NAME` (run from an empty folder, so no `.env`): exit code 1, the message names `DB_NAME`; the (dummy) password is not printed.
- `/api/nope?token=…` and `/nope`: 404 `{"error":{"code":"NOT_FOUND",…,"requestId"}}`, no stack trace.
- `localhost:5173` shows "API reachable" (seen by Maria).
- Root `format:check`, `lint`, `typecheck`, `build`, `test` (backend 5, frontend 3) pass; CI green on #1.
- No entities, repositories, migrations or auth packages; `taskflow` and `taskflow_test` have 0 tables.

**For part 2:**

- `npm audit`: 2 **low** findings, the same advisory in `minimatch` 11.0.6–11.0.9 (GHSA-3924-r96c-gp9w) through `@nestjs/cli` (a development tool, not in the running app). **Decision (7 December 2026): leave it, check again in M1.** `minimatch` 11.0.10 fixes it, but `@nestjs/cli` 12.0.15 (the newest) pins exactly 11.0.9, so `npm audit fix` downgraded `@nestjs/cli` to 12.0.13 with an older `minimatch` (3 **high** findings); that was undone. Forcing 11.0.10 with npm `overrides` was declined (a rule the plan doesn't have).
- Start-up configuration errors print through NestJS's default logger: local time and a stack trace in the server console (they happen before our UTC logger is set up). Nothing reaches a client.
- 2a (root files) reviewed. `README.md` updated: no "later step" markers; build `taskflow-shared` after `npm install`; configuration (`.env`, `.env.test`, optional frontend `.env`); running with three terminals; CI. The public GitHub repository is intended (Maria, 7 December 2026); no secrets are committed, and no `.env` is in the history.
- 2b (shared) reviewed, no changes. Typing `ErrorResponse.code` as `ErrorCode` was tried and undone: the backend filter's own payload type uses `string`, so the build failed. **Decision (7 December 2026): keep `string` for now** (see "For later").
- 2c (backend) reviewed, no changes: everything matches the plan and the M0 decisions.
- 2d (frontend) reviewed. One fix: `eslint-config-prettier` was imported by the frontend's `eslint.config.mjs` but declared only in the backend's `package.json`; it worked only because workspaces share one `node_modules`. Now declared in the frontend too (`^10.1.9`, same as the backend; nothing new downloaded).
- 2e (CI) reviewed, no changes: matches the plan. Notes: each push to a pull request's branch runs CI twice (push and pull request triggers, deliberate); no `timeout-minutes` (GitHub's 6-hour limit applies); actions pinned by major version.
- **`main` protected (7 December 2026):** a repository ruleset set by Maria in GitHub's settings. Changes only through pull requests (0 approvals, as Maria is the only developer); required status check `check` (the CI job); force pushes and deletion blocked. Confirmed through GitHub's public API (`"protected": true`).

**For later** (found in the review; none blocks M0):

- **M2:** type `ErrorResponse.code` as `ErrorCode`, together with the filter's `OwnPayload` type and its check of codes coming from our own exceptions.
- **M2:** `redact()` matches its ten key names exactly; `dbPassword` or `accessToken` would not be hidden. Keep this in mind when new log fields arrive.
- **M1/M2:** unit tests for `redact()` and `toFieldErrors()` (today checked only with throwaway scripts), and an automated test for the 503 health response.
- **Any time (small):** the request log line is written on the response's `finish` event, so a request the browser cancels gets no line; `close` would cover both.
- **Any time (small):** the backend turns on Vitest globals (`globals: true`, `vitest/globals` in `tsconfig.json`, which also applies to the build), while its tests import `describe`/`it` explicitly; the frontend has globals off.
- **Cosmetic:** start-up configuration errors use NestJS's default logger (local time, stack trace in the server console), because `@nestjs/config` checks the variables while `app.module` loads, before `main.ts` runs.

## After step 7

M0 is complete when #1 is reviewed and merged. Then M1, Database foundation, on a new branch.
