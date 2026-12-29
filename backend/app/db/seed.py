"""Test data for local development. Safe to run more than once.

Rooms are real PWr lecture rooms (room / building, seats and equipment) from the
list of lecture rooms published by PWr (sale_wykladowe_w11, 2024-09-13).
Bookings are added only when the db has none yet, so a rerun never duplicates them.
"""

import asyncio
import random
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert

from app.core.security import hash_password
from app.db.session import SessionLocal, engine
from app.models import Booking, BookingStatus, Room, User, UserRole

LOCAL_TZ = ZoneInfo("Europe/Warsaw")

USERS = [
    ("admin@example.com", "admin123", "Test Admin", UserRole.ADMIN),
    ("user@example.com", "user123", "Test User", UserRole.USER),
    ("anna.nowak@example.com", "user123", "Anna Nowak", UserRole.USER),
    ("piotr.wisniewski@example.com", "user123", "Piotr Wiśniewski", UserRole.USER),
    (
        "katarzyna.zielinska@example.com",
        "user123",
        "Katarzyna Zielińska",
        UserRole.USER,
    ),
    ("michal.kaminski@example.com", "user123", "Michał Kamiński", UserRole.USER),
    ("dr.lewandowski@example.com", "user123", "dr Tomasz Lewandowski", UserRole.USER),
]

PROJECTOR = "Projector + PC (Office, Acrobat Reader)"
SOFTWARE_LAB = (
    "Projector + PC with Matlab, Origin, Zemax, LabView, Anaconda, Python, Maple, "
    "Statistica, AutoCAD. Whiteboard"
)

ROOMS = [
    {
        "name": "204 / A-1",
        "building": "A-1",
        "capacity": 80,
        "description": f"Main building. {PROJECTOR}, black + mobile whiteboard",
    },
    {
        "name": "249 / A-1",
        "building": "A-1",
        "capacity": 17,
        "description": SOFTWARE_LAB,
    },
    {
        "name": "250 / A-1",
        "building": "A-1",
        "capacity": 17,
        "description": SOFTWARE_LAB,
    },
    {
        "name": "314 / A-1",
        "building": "A-1",
        "capacity": 120,
        "description": f"Lecture hall. {PROJECTOR}, blackboard, microphone",
    },
    {
        "name": "320a / A-1",
        "building": "A-1",
        "capacity": 36,
        "description": f"{PROJECTOR}, blackboard",
    },
    {
        "name": "321 / A-1",
        "building": "A-1",
        "capacity": 56,
        "description": f"{PROJECTOR}, blackboard",
    },
    {
        "name": "322 / A-1",
        "building": "A-1",
        "capacity": 220,
        "description": f"Large lecture hall. {PROJECTOR}, blackboard, microphone",
    },
    {
        "name": "A2 / L-1",
        "building": "L-1",
        "capacity": 60,
        "description": "No windows. Projector, black + white board",
    },
    {
        "name": "110 / L-1",
        "building": "L-1",
        "capacity": 30,
        "description": f"{PROJECTOR}, green sliding board + whiteboard",
    },
    {
        "name": "202 / C-7",
        "building": "C-7",
        "capacity": 30,
        "description": f"{PROJECTOR}, green sliding board, air conditioning",
    },
    {
        "name": "303 / C-7",
        "building": "C-7",
        "capacity": 30,
        "description": f"{PROJECTOR}, green sliding board, air conditioning",
    },
    {
        "name": "303a / C-7",
        "building": "C-7",
        "capacity": 30,
        "description": f"{PROJECTOR}, green sliding board, air conditioning",
    },
    {
        "name": "301 / D-2",
        "building": "D-2",
        "capacity": 316,
        "description": f"Biggest hall. {PROJECTOR}, black + white board, microphone",
    },
    {
        "name": "118a / D-1",
        "building": "D-1",
        "capacity": 17,
        "description": f"Small seminar room. {PROJECTOR}",
    },
    {
        "name": "304b / D-1",
        "building": "D-1",
        "capacity": 17,
        "description": f"Small seminar room. {PROJECTOR}, whiteboard",
    },
    {
        "name": "312b / D-1",
        "building": "D-1",
        "capacity": 48,
        "description": f"{PROJECTOR}, full blackout, black + mobile whiteboard",
    },
]

# Class blocks used at PWr
SLOTS = [
    (time(7, 30), time(9, 0)),
    (time(9, 15), time(11, 0)),
    (time(11, 15), time(13, 0)),
    (time(13, 15), time(15, 0)),
    (time(15, 15), time(16, 55)),
    (time(17, 5), time(18, 45)),
]

TITLES = [
    "Bazy danych - wykład",
    "Bazy danych - laboratorium",
    "Programowanie obiektowe - laboratorium",
    "Inżynieria oprogramowania - projekt",
    "Systemy operacyjne - wykład",
    "Sieci komputerowe - ćwiczenia",
    "Analiza matematyczna - ćwiczenia",
    "Algebra z geometrią analityczną - wykład",
    "Fizyka - wykład",
    "Konsultacje",
    "Koło naukowe",
    "Spotkanie zespołu projektowego",
    "Seminarium dyplomowe",
    "Kolokwium poprawkowe",
]

DAYS_AHEAD = 14
BOOKINGS_PER_DAY = 14


def at(day: date, moment: time) -> datetime:
    return datetime.combine(day, moment, tzinfo=LOCAL_TZ)


def weekdays(start: date, count: int) -> list[date]:
    days = [start + timedelta(days=offset) for offset in range(count)]
    return [day for day in days if day.weekday() < 5]


def make_bookings(rooms: list[Room], users: list[User]) -> list[Booking]:
    # Fixed seed, so every run gives the same week plan
    rng = random.Random(2026)
    today = datetime.now(LOCAL_TZ).date()
    days = weekdays(today - timedelta(days=7), 7 + DAYS_AHEAD)
    bookings = []
    for day in days:
        # Each (room, slot) pair is used once a day, so bookings never overlap
        pairs = rng.sample(
            [(room, slot) for room in rooms for slot in SLOTS], BOOKINGS_PER_DAY
        )
        for room, (start, end) in pairs:
            starts_at = at(day, start)
            status = (
                BookingStatus.CANCELLED if rng.random() < 0.1 else BookingStatus.ACTIVE
            )
            bookings.append(
                Booking(
                    room_id=room.id,
                    user_id=rng.choice(users).id,
                    title=rng.choice(TITLES),
                    starts_at=starts_at,
                    ends_at=at(day, end),
                    status=status,
                )
            )
    return bookings


async def seed() -> None:
    users = [
        {
            "email": email,
            "password_hash": hash_password(password),
            "full_name": full_name,
            "role": role,
        }
        for email, password, full_name, role in USERS
    ]

    async with SessionLocal() as session:
        await session.execute(
            insert(User).values(users).on_conflict_do_nothing(index_elements=["email"])
        )
        await session.execute(
            insert(Room).values(ROOMS).on_conflict_do_nothing(index_elements=["name"])
        )
        await session.commit()

        if not await session.scalar(select(func.count()).select_from(Booking)):
            names = [room["name"] for room in ROOMS]
            emails = [email for email, *_ in USERS if email != "admin@example.com"]
            rooms = list(
                await session.scalars(select(Room).where(Room.name.in_(names)))
            )
            people = list(
                await session.scalars(select(User).where(User.email.in_(emails)))
            )
            session.add_all(make_bookings(rooms, people))
            await session.commit()

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
