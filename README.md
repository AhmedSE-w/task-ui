# Task UI

A web UI for the [task service](https://github.com/AhmedSE-w/task-service) API.
React + Vite. It has no backend of its own: every `/v1/...` request is forwarded to the task service.

Jira-like layout: a left menu, and tasks as a board (one column per status, drag a card to move it)
or as a list. Colors follow hudhud.sa (mint `#10E391`, dark teal `#184E58`).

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

3. Open http://localhost:5173 and pick a user (for example `ali` as manager).

The API key comes from `VITE_API_KEY` (default `portal-dev-key`, the key the task service seeds for development).

## Screens

| URL              | Screen               | Who                                        |
| ---------------- | -------------------- | ------------------------------------------ |
| `/`              | Who are you?         | everyone (the service has no login)        |
| `/tasks`         | My tasks / All tasks | board or list; worker sees own tasks only  |
| `/tasks/new`     | New task             | manager, admin                             |
| `/tasks/:id`     | Task details         | everyone; buttons depend on status + role  |
| `/projects`      | Projects             | manager, admin                             |
| `/projects/:id`  | Project page         | manager, admin (progress, bulk add, split) |
| `/workflows/new` | New workflow         | admin                                      |

## Code map

```
src/
  api.js          every request to the task service (adds the 3 headers)
  workflow.js     which move buttons to show (copy of the default workflow rules)
  format.js       dates, status text, history sentences
  session.js      who is using the UI (name + role)
  useLoad.js      load data when a screen opens, reload after a change
  useView.js      remembers board or list
  components/     left menu, board, task table, avatars, small pieces (badges, errors, modal)
  pages/          one file per screen
```

The UI hides buttons the user may not use, but the real rules stay in the backend:
if a request is refused, the backend's error message is shown on the screen.

## Scripts

`pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm format` · `pnpm format:check`
