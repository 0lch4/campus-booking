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

- `src/App.tsx`: routes
- `src/components/`: shared components, e.g. `Layout` with the nav
- `src/pages/`: one component per route
