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

| Command           | What it does                             |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | dev server with hot reload               |
| `npm run build`   | type check + production build to `dist/` |
| `npm run preview` | serve the production build locally       |
| `npm run lint`    | ESLint                                   |
| `npm run format`  | Prettier, fixes files                    |

## Structure

- `src/App.tsx`: routes, pages inside `RequireAuth` need a logged in user
- `src/api/client.ts`: `api()` for backend calls, adds the token and turns errors into `ApiError`
- `src/auth/`: login state, use `useAuth()` in components to get the user, `login`, `logout`
- `src/components/`: shared components, e.g. `Layout` with the nav
- `src/hooks/useApi.ts`: loads data for a page, gives `data`, `error`, `loading`, `reload()`
- `src/pages/`: one component per route
- `src/utils/time.ts`: forms use local time, the API uses UTC, helpers convert between them

The token is kept in `localStorage`. Any request that gets 401 logs the user out, e.g. when the token expires after `JWT_EXPIRE_MINUTES`.
