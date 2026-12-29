# Frontend

React + TypeScript app built with Vite, routing with React Router.

## Run locally

```
npm ci
npm run dev
```

- App: http://localhost:5173
- Requests to `/api` are proxied to the backend on http://localhost:8000, so start the backend first (see `backend/README.md`).

## Scripts

| Command              | What it does                             |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | dev server with hot reload               |
| `npm run build`      | type check + production build to `dist/` |
| `npm run preview`    | serve the production build locally       |
| `npm run lint`       | ESLint                                   |
| `npm run format`     | Prettier, fixes files                    |
| `npm test`           | Vitest, runs all tests once              |
| `npm run test:watch` | Vitest in watch mode                     |

## Structure

- `src/App.tsx`: routes, pages inside `RequireAuth` need a logged in user
- `src/api/client.ts`: `api()` for backend calls, adds the token and turns errors into `ApiError`
- `src/auth/`: login state, use `useAuth()` in components to get the user, `login`, `logout`
- `src/components/`: shared components, e.g. `Layout` with the nav
- `src/hooks/useApi.ts`: loads data for a page, gives `data`, `error`, `loading`, `reload()`
- `src/pages/`: one component per route
- `src/utils/time.ts`: forms use local time, the API uses UTC, helpers convert between them
- `src/test/`: test setup and helpers, `mockApi()` fakes backend replies, `renderApp()` renders the app on a path

Tests sit next to the file they test (`*.test.ts(x)`), they run in happy-dom and never call the real backend.

The token is kept in `localStorage`. Any request that gets 401 logs the user out, e.g. when the token expires after `JWT_EXPIRE_MINUTES`.

## Docker

The image builds the app and serves it with nginx on port 80. nginx also proxies `/api` to the backend, so the app works on one address like in dev.

```
docker build -t campus-booking-frontend frontend
docker run --rm --network campus-booking_default -p 8080:80 campus-booking-frontend
```

Run from the repo root. The backend has to run in the same Docker network under the name `backend`: add `--name backend` to its `docker run` command from `backend/README.md`. Or point the frontend somewhere else with `BACKEND_URL`, e.g. `-e BACKEND_URL=http://api:8000`. Then open http://localhost:8080.

- The backend address is looked up through Docker's DNS, so the frontend has to be in a user-defined network (compose creates one). On the default network pages load, but `/api` returns 502.
- If the backend is down, `/api` returns 502 and the pages still load.
