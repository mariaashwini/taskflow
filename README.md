# TaskFlow

A personal task manager: register and verify your email, log in, create and organise tasks, recover deleted tasks from a Trash for 30 days, and see a dashboard.

The project is being built milestone by milestone. **Current milestone: M0, Project Initialization:** the foundation (tooling, a health check, a placeholder status page, tests and CI), with no features yet.

## Repository layout

One Git repository with three projects, linked by [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces):

```text
taskflow/
├── taskflow-backend/     NestJS API (port 3000, routes under /api)
├── taskflow-frontend/    React app (Vite dev server, port 5173)
├── taskflow-shared/      TypeScript shared by both apps (@taskflow/shared)
├── docs/                 requirements, architecture, plans and progress
└── .github/workflows/    CI
```

## Prerequisites

### Node.js 26

The required version is in `.nvmrc` and in `engines` in `package.json`.

On a machine that also needs other Node.js versions, use a version manager. On Windows with [nvm-windows](https://github.com/coreybutler/nvm-windows), in a terminal opened as Administrator:

```powershell
nvm use 26.13.1
node --version   # v26.x
npm --version
```

### MariaDB 11.4 LTS, installed locally (no Docker)

The backend expects a MariaDB 11.4 server that is already running and set up:

| Setting                     | Value                                                                   |
| --------------------------- | ----------------------------------------------------------------------- |
| Server time zone            | `default_time_zone = '+00:00'` (UTC)                                    |
| Character set and collation | `utf8mb4` / `utf8mb4_uca1400_ai_ci`                                     |
| Development database        | `taskflow`                                                              |
| Test database               | `taskflow_test` (automated tests empty its tables)                      |
| User                        | `taskflow`@`localhost`, with all privileges on those two databases only |
| Connection                  | `DB_HOST=127.0.0.1`, `DB_PORT=3307`, `DB_SSL=false`                     |

The database password belongs only in your local `.env` files, which are never committed.

To check the server manually (the `--skip-ssl` flag is needed only if your MariaDB client requires TLS and the server has none):

```powershell
mariadb -h 127.0.0.1 -P 3307 -u taskflow -p --skip-ssl -e "SELECT @@version, @@time_zone, @@collation_server;"
```

Run the query to check the server version: `mariadb --version` reports only the client's version.

### Git

Any recent version.

## Setup

```powershell
git clone <repository-url> taskflow
cd taskflow
npm install
npm run build -w taskflow-shared
```

`npm install` at the root installs all three projects at once and records exact versions in the single `package-lock.json`.

Both apps import `@taskflow/shared` from its compiled `dist/` folder, so build it once after installing. Until then, `lint`, `typecheck`, `test` and the dev servers fail because `@taskflow/shared` can't be found.

## Configuration

`.env` files hold local settings and are never committed; each project has a committed `.env.example` to copy.

**Backend (required):** copy `taskflow-backend/.env.example` to `taskflow-backend/.env` and set `DB_PASSWORD`. The backend checks every variable at start-up and refuses to start, naming the variable, if one is missing or invalid.

**Backend tests (required for `npm test`):** create `taskflow-backend/.env.test` with:

```dotenv
NODE_ENV=test
DB_NAME=taskflow_test
LOG_LEVEL=warn
```

The other variables come from `.env`. Tests refuse to run unless `NODE_ENV=test` and `DB_NAME=taskflow_test`, so they can never touch the development database.

**Frontend (optional):** the dev server forwards `/api` to `http://localhost:3000`. To use another address, copy `taskflow-frontend/.env.example` to `.env` and change `API_PROXY_TARGET`. The frontend has no secrets: only `VITE_` variables would reach the browser, and there are none.

## Running

Make sure MariaDB is running (WampServer), then use three terminals from the repository root:

```powershell
npm run dev -w taskflow-shared            # 1: recompiles the shared code on save
npm run start:dev -w taskflow-backend     # 2: the API on http://localhost:3000
npm run dev -w taskflow-frontend          # 3: the web app
```

Open <http://localhost:5173>. The status page shows "API reachable" when the frontend, the `/api` proxy, the backend and the database are connected. The browser only talks to the Vite dev server, which forwards `/api` requests to the backend, so there is one origin and no CORS.

`GET /api/health` answers `200 {"status":"ok","database":"up"}`, or `503` with `"database":"down"` when MariaDB is unreachable.

## Root scripts

Run from the repository root:

| Script                 | What it does                                                    |
| ---------------------- | --------------------------------------------------------------- |
| `npm run build`        | Builds `taskflow-shared` first, then the backend and frontend   |
| `npm run lint`         | Runs ESLint in every project that has it                        |
| `npm run typecheck`    | Runs the TypeScript check in every project that has it          |
| `npm test`             | Runs the tests in every project (backend tests need MariaDB)    |
| `npm run format`       | Formats every file with Prettier                                |
| `npm run format:check` | Reports formatting problems without changing files (used by CI) |

Each project also has its own scripts (`npm run <script> -w <project>`), for example `test:watch`, and in the backend `test:e2e` and `test:cov`.

CI (GitHub Actions) runs `format:check`, `lint`, `typecheck`, `test` and `build` on every push and pull request, with its own temporary MariaDB 11.4.

## Documentation

- `docs/requirements-v1.md` and `docs/requirements-v2.md`: requirements (v2 overrides v1 where they differ)
- `docs/technical-architecture.md`: approved architecture and milestones M0 to M8
- `docs/sign-off.md`: sign-off report and decisions P1 to P4
- `docs/project-initialization-plan.md`: the plan for M0
- `docs/PROGRESS.md`: where the work stands and what has been verified
