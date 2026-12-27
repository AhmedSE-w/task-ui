# Task UI

A web UI for the [task service](https://github.com/AhmedSE-w/task-service) API.
React + Vite. It has no backend of its own: every `/v1/...` request is forwarded to the task service.

Jira-like layout: a left menu, and tasks as a board (one column per status, drag a card to move it)
or as a list. Colors follow hudhud.sa (mint `#10E391`, dark teal `#184E58`).

**Live:** https://task-ui-tr7x.onrender.com (API docs: https://task-service-8nru.onrender.com/docs).
It runs on Render's free plan, so the first request after a quiet while can take about a minute.

## Run

1. Start the task service (in the `task-service` folder):

   ```
   docker compose up -d --build
   ```

2. Start the UI (in this folder):

   ```
   pnpm install
   pnpm dev
   ```

3. Open http://localhost:5173 and log in with one of the demo users of the task service: `omar` (admin), `ali` (manager), `ahmed` or `faisal` (worker). Their password is in the task service's `docker-compose.yml` (`DEMO_USERS_PASSWORD`).

The API key comes from `VITE_API_KEY` (default `portal-dev-key`, the key the task service seeds for development).

## Screens

| URL              | Screen               | Who                                        |
| ---------------- | -------------------- | ------------------------------------------ |
| `/`              | Log in               | everyone                                   |
| `/tasks`         | My tasks / All tasks | board or list; worker sees own tasks only  |
| `/tasks/new`     | New task             | manager, admin                             |
| `/tasks/:id`     | Task details         | everyone; buttons depend on status + role  |
| `/projects`      | Projects             | manager, admin                             |
| `/projects/:id`  | Project page         | manager, admin (progress, bulk add, split) |
| `/workflows/new` | New workflow         | admin                                      |

## Code map

```
src/
  api.js          every request to the task service (adds the api key and the token)
  workflow.js     which move buttons to show, from the task's own workflow
  format.js       dates, status text, history sentences
  session.js      who is logged in (name, role and token)
  useLoad.js      load data when a screen opens, reload after a change
  useView.js      remembers board or list
  useWorkflows.js loads the workflows (GET /v1/workflows)
  useUsers.js     loads the users to pick from (GET /v1/users, managers only)
  components/     left menu, board, task table, avatars, small pieces (badges, errors, modal)
  pages/          one file per screen
```

The login returns a token (JWT) that works for 8 hours and is sent with every request.
When the backend no longer accepts it, the UI goes back to the login screen.

The UI hides buttons the user may not use, but the real rules stay in the backend:
if a request is refused, the backend's error message is shown on the screen.

Each task follows its own workflow: a manager picks one in "New task" or "Add many tasks",
and the buttons and board columns come from that workflow's moves.
This needs `GET /v1/workflows` (task-service PR #43). Without it, the UI falls back to the default workflow.

People are picked from a list, not typed. This needs `GET /v1/users`,
so deploy the task service before this UI.

## Deploy (Render)

Three free services in the same region:

| Service        | Type        | Settings                                                                                                                                                  |
| -------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database       | Postgres    | —                                                                                                                                                         |
| `task-service` | Web Service | Docker from the task-service repo; `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `DEMO_USERS_PASSWORD`; health check `/health` |
| `task-ui`      | Static Site | build `npm install -g pnpm@12.14.0 && pnpm install --frozen-lockfile && pnpm run build`, publish `dist`, `NODE_VERSION=24`                                |

The static site needs two rewrite rules, in this order:

1. `/v1/*` → `https://<task-service URL>/v1/*` (does what the Vite proxy does on your machine)
2. `/*` → `/index.html` (so a link like `/tasks` opens the app, not a 404)

The repos are connected by their public URL, so a new commit is not deployed by itself: use **Manual Deploy** in Render.

## Scripts

`pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm format` · `pnpm format:check`
