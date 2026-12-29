# Data model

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
        int room_id FK
        int equipment_id FK
        int user_id FK
        varchar title
        timestamptz starts_at
        timestamptz ends_at
        booking_status status
        timestamptz created_at
    }
```

## Tables

### users

| Column | Type | Notes |
|---|---|---|
| id | int | PK |
| email | varchar(255) | unique, used for login |
| password_hash | varchar(255) | bcrypt |
| full_name | varchar(255) | |
| role | enum `user_role` | `user` / `admin`, default `user` |
| created_at | timestamptz | default `now()` |

### rooms

| Column | Type | Notes |
|---|---|---|
| id | int | PK |
| name | varchar(100) | unique, e.g. `A-101` |
| building | varchar(100) | |
| capacity | int | `> 0` |
| description | text | nullable |
| is_active | boolean | default `true`, rooms are never hard deleted because bookings reference them |
| created_at | timestamptz | default `now()` |

### equipment

One physical item, e.g. `Laptop Dell Latitude 5440 #03`. Booked like a room.

| Column | Type | Notes |
|---|---|---|
| id | int | PK |
| name | varchar(100) | unique |
| category | enum `equipment_category` | `laptop` / `projector` / `camera` / `audio` / `vr` / `3d_printer` / `electronics` / `measurement` / `other` |
| inventory_number | varchar(50) | unique |
| location | varchar(100) | where to pick it up, e.g. `C-16, room 101` |
| description | text | nullable |
| is_active | boolean | default `true`, never hard deleted, like rooms |
| created_at | timestamptz | default `now()` |

### bookings

| Column | Type | Notes |
|---|---|---|
| id | int | PK |
| room_id | int | FK → `rooms.id`, nullable |
| equipment_id | int | FK → `equipment.id`, nullable |
| user_id | int | FK → `users.id` |
| title | varchar(200) | e.g. `Project meeting` |
| starts_at | timestamptz | stored in UTC |
| ends_at | timestamptz | stored in UTC, `> starts_at` |
| status | enum `booking_status` | `active` / `cancelled`, default `active` |
| created_at | timestamptz | default `now()` |

## Constraints

- `CHECK (ends_at > starts_at)`
- `CHECK (num_nonnulls(room_id, equipment_id) = 1)`: a booking is for a room or for an item
- No overlapping active bookings for the same room, enforced in the db (needs `btree_gist`):

```sql
EXCLUDE USING gist (
    room_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
) WHERE (status = 'active')
```

The same `EXCLUDE` exists for `equipment_id`. With `NULL` ids nothing collides, so room bookings never block items and the other way round.

`[)` means a booking ending at 10:00 doesn't collide with one starting at 10:00. Cancelled bookings don't block the slot.
