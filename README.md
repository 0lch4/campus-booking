# campus-booking
Project for EMPPP course

## Run the whole app

```
cp .env.example .env    # then set JWT_SECRET
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
docker compose exec backend python -m app.db.seed    # test users + rooms, once
```

- App: http://localhost:8080, API docs: http://localhost:8080/api/docs
- Services: `db`, `migrate` (runs the migrations and exits, the backend starts after it), `backend`, `frontend` (nginx, proxies `/api` to the backend)
- `docker-compose.dev.yml` builds the images from local code and publishes the backend on `localhost:8000` for `npm run dev`
- Without the dev file, `docker compose up -d` pulls the images from GHCR, they're published by CI. Use `IMAGE_TAG` in `.env` to pick a version (default `latest`).
- Stop with `docker compose -f docker-compose.yml -f docker-compose.dev.yml down`, add `-v` to also delete the db data.

To skip the `-f` flags, add `COMPOSE_FILE=docker-compose.yml;docker-compose.dev.yml` to `.env` (use `:` instead of `;` on Linux / macOS).

## Images

`.github/workflows/images.yml` builds the backend and frontend images and pushes them to GHCR (`ghcr.io/0lch4/campus-booking-backend`, `-frontend`):

- push to `main`: `latest` + `sha-<commit>`
- tag `v1.2.0`: `1.2.0` + `1.2`
- can also be started by hand in Actions (Run workflow)

## Database

```
cp .env.example .env
docker compose up -d db
```

Postgres runs on `localhost:5432`, data is kept in the `pgdata` volume. Scripts in `db/init/` run only on first start (empty volume), to rerun them: `docker compose down -v`.

## Lint + pre-commit

Backend uses ruff, frontend uses ESLint + Prettier. Hooks run on every commit.

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Linux / macOS: source .venv/bin/activate
pip install -e ".[dev]"
cd ../frontend
npm ci
cd ..
pre-commit install
```

To check all files: `pre-commit run --all-files`

## CI

`.github/workflows/ci.yml` runs on every PR and push to `develop` / `main`:

- backend: ruff check + format check, pytest on a Postgres service
- frontend: ESLint, Prettier check, vitest, build
