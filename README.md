# campus-booking

Room booking app for a campus, project for EMPPP course.

Users log in, look through rooms and equipment (laptops, projectors, cameras, kits...) and book them for a time slot. The db doesn't allow two active bookings of the same room or item at the same time. Admins add, edit and deactivate rooms and equipment.

## Stack

- backend: FastAPI, SQLAlchemy (async), Alembic, PostgreSQL, JWT
- frontend: React + TypeScript, Vite, React Router
- Docker compose, GitHub Actions, images in GHCR

## Run locally

Needs Docker with compose.

```
cp .env.example .env    # then set JWT_SECRET, at least 32 chars
docker compose up -d
docker compose exec backend python -m app.db.seed    # test users, rooms + equipment, once
```

- App: http://localhost:8080
- API docs (Swagger): http://localhost:8080/api/docs
- Stop: `docker compose down`, add `-v` to also delete the db data

`docker compose up -d` pulls the images from GHCR (published by CI on merge to `main`). Use `IMAGE_TAG` in `.env` to pick a version, default `latest`.

To build the images from local code instead:

```
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

The dev file also publishes the backend on `localhost:8000` for `npm run dev`. To skip the `-f` flags, add `COMPOSE_FILE=docker-compose.yml;docker-compose.dev.yml` to `.env` (use `:` instead of `;` on Linux / macOS).

### Test accounts

Created by the seed, together with 16 real PWr lecture rooms (e.g. `204 / A-1`, `301 / D-2`, with real seats + equipment) 92 pieces of equipment (e.g. Dell Latitude 5440, Epson EB-L210W, Meta Quest 3, Prusa MK4, Raspberry Pi 5) and ~400 room + equipment bookings in PWr class blocks (7:30-9:00, 9:15-11:00, ...) from a week ago to 2 weeks ahead.

| Email | Password | Role |
|---|---|---|
| admin@example.com | admin123 | admin |
| user@example.com | user123 | user, has own bookings |

More users (`anna.nowak@example.com`, `piotr.wisniewski@example.com`, ...) also have password `user123`. Bookings are added only to an empty db, rerunning the seed doesn't duplicate them.

### Services

| Service | What it does |
|---|---|
| `db` | Postgres 17, data in the `pgdata` volume, port 5432 |
| `migrate` | runs `alembic upgrade head` and exits, the backend starts after it |
| `backend` | API on port 8000 inside the network |
| `frontend` | nginx with the built app on http://localhost:8080, proxies `/api` to the backend |

Scripts in `db/init/` run only on first start of the db (empty volume), to rerun them: `docker compose down -v`.

## Data model

```mermaid
erDiagram
    users ||--o{ bookings : makes
    rooms ||--o{ bookings : has
    equipment ||--o{ bookings : has

    users {
        int id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        user_role role
        timestamptz created_at
    }

    rooms {
        int id PK
        varchar name UK
        varchar building
        int capacity
        text description
        boolean is_active
        timestamptz created_at
    }

    equipment {
        int id PK
        varchar name UK
        equipment_category category
        varchar inventory_number UK
        varchar location
        text description
        boolean is_active
        timestamptz created_at
    }

    bookings {
        int id PK
        int room_id FK "null for equipment"
        int equipment_id FK "null for rooms"
        int user_id FK
        varchar title
        timestamptz starts_at
        timestamptz ends_at
        booking_status status
        timestamptz created_at
    }
```

A booking is for a room or an item, never both (`CHECK`). Overlapping active bookings of one room or item are blocked by an `EXCLUDE` constraint on `tstzrange(starts_at, ends_at, '[)')`, so 9:00–10:00 and 10:00–11:00 can both exist. Cancelled bookings don't block the slot. Rooms and equipment are never deleted, only deactivated, because bookings reference them.

More in [docs/data-model.md](docs/data-model.md), endpoints in [docs/api.md](docs/api.md).

## Development

Without Docker for the app, only the db in Docker:

```
docker compose up -d db
```

Backend, see [backend/README.md](backend/README.md). Outside Docker set `POSTGRES_HOST=localhost` in `.env`, `db` only resolves inside the Docker network.

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Linux / macOS: source .venv/bin/activate
pip install -e ".[dev]"
alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --reload
```

Frontend, see [frontend/README.md](frontend/README.md):

```
cd frontend
npm ci
npm run dev    # http://localhost:5173, /api goes to localhost:8000
```

### Lint + pre-commit

Backend uses ruff, frontend uses ESLint + Prettier. After the setup above:

```
pre-commit install
pre-commit run --all-files    # check all files
```

### Tests

| | Command | Notes |
|---|---|---|
| backend | `cd backend && pytest` | needs the db running, uses a separate `campus_booking_test` db |
| frontend | `cd frontend && npm test` | vitest, backend is mocked |

## CI

- `.github/workflows/ci.yml`: on every PR and push to `develop` / `main`
  - backend: ruff check + format check, pytest on a Postgres service
  - frontend: ESLint, Prettier check, vitest, build
- `.github/workflows/images.yml`: builds the backend and frontend images and pushes them to GHCR (`ghcr.io/0lch4/campus-booking-backend`, `-frontend`)
  - push to `main`: `latest` + `sha-<commit>`
  - tag `v1.2.0`: `1.2.0` + `1.2`
  - can also be started by hand in Actions (Run workflow)

## Workflow

- branch `feature/<issue nr>-<desc>` from `develop`
- PR into `develop`, 1 approve, squash merge
- after a sprint `develop` goes into `main`, which also publishes new images

## Structure

```
backend/     FastAPI app, migrations, tests
frontend/    React app, tests, nginx config
db/init/     SQL run on first db start (btree_gist)
docs/        data model + API
.github/     CI + image pipelines
```
