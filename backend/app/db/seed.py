"""Test data for local development. Safe to run more than once.

Rooms are real PWr lecture rooms (room / building, seats and equipment) from the
list of lecture rooms published by PWr (sale_wykladowe_w11, 2024-09-13).
Equipment is what a faculty lends out: laptops, projectors, cameras, kits.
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
from app.models import (
    Booking,
    BookingStatus,
    Equipment,
    EquipmentCategory,
    Room,
    User,
    UserRole,
)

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

# (model, category, units, pick-up place, inventory prefix, description)
EQUIPMENT_MODELS = [
    (
        "Laptop Dell Latitude 5440",
        EquipmentCategory.LAPTOP,
        8,
        "C-16, room 101",
        "W4N/2024/L",
        "i5-1335U, 16 GB RAM, 512 GB SSD, Windows 11 + Ubuntu",
    ),
    (
        "Laptop Lenovo ThinkPad T14 Gen 4",
        EquipmentCategory.LAPTOP,
        6,
        "C-16, room 101",
        "W4N/2023/L",
        "Ryzen 7 PRO, 32 GB RAM, Docker + VS Code",
    ),
    (
        "MacBook Air M2",
        EquipmentCategory.LAPTOP,
        3,
        "C-16, room 101",
        "W4N/2024/M",
        '13.6", 16 GB RAM, Xcode, for iOS projects',
    ),
    (
        "Projektor Epson EB-L210W",
        EquipmentCategory.PROJECTOR,
        4,
        "A-1, room 001 (dział techniczny)",
        "PWR/2023/P",
        "Laser, 4500 lm, HDMI + VGA, with remote and cable kit",
    ),
    (
        "Projektor przenośny BenQ GV31",
        EquipmentCategory.PROJECTOR,
        2,
        "A-1, room 001 (dział techniczny)",
        "PWR/2022/P",
        "Mini, battery, for small rooms",
    ),
    (
        "Ekran przenośny 180 cm na statywie",
        EquipmentCategory.PROJECTOR,
        2,
        "A-1, room 001 (dział techniczny)",
        "PWR/2021/E",
        "16:10, tripod",
    ),
    (
        "Kamera Sony FDR-AX43",
        EquipmentCategory.CAMERA,
        2,
        "D-1, room 05 (studio)",
        "PWR/2023/K",
        "4K, with tripod and 2 batteries, for recording lectures",
    ),
    (
        "Aparat Canon EOS R50 + 18-45 mm",
        EquipmentCategory.CAMERA,
        2,
        "D-1, room 05 (studio)",
        "PWR/2024/K",
        "Photo + 4K video, SD 128 GB",
    ),
    (
        "Kamera konferencyjna Logitech Rally Bar Mini",
        EquipmentCategory.CAMERA,
        2,
        "A-1, room 001 (dział techniczny)",
        "PWR/2024/K",
        "For hybrid classes, USB",
    ),
    (
        "Mikrofon bezprzewodowy Shure BLX24/SM58",
        EquipmentCategory.AUDIO,
        3,
        "A-1, room 001 (dział techniczny)",
        "PWR/2022/A",
        "Handheld, with receiver",
    ),
    (
        "Mikrofon krawatowy Rode Wireless GO II",
        EquipmentCategory.AUDIO,
        3,
        "D-1, room 05 (studio)",
        "PWR/2023/A",
        "2 transmitters, USB-C",
    ),
    (
        "Głośnik przenośny JBL PartyBox Encore",
        EquipmentCategory.AUDIO,
        1,
        "A-1, room 001 (dział techniczny)",
        "PWR/2023/A",
        "With wireless mic, for events",
    ),
    (
        "Gogle VR Meta Quest 3",
        EquipmentCategory.VR,
        4,
        "C-16, room L2.3",
        "W4N/2024/V",
        "128 GB, with controllers, Unity dev mode on",
    ),
    (
        "Gogle VR HTC Vive Pro 2",
        EquipmentCategory.VR,
        1,
        "C-16, room L2.3",
        "W4N/2022/V",
        "PC VR, base stations in the room, book with the lab PC",
    ),
    (
        "Drukarka 3D Prusa MK4",
        EquipmentCategory.PRINTER_3D,
        2,
        "C-16, room L0.7",
        "W4N/2024/D",
        "PLA / PETG, 25x21x22 cm, bring your own filament or ask",
    ),
    (
        "Drukarka 3D Bambu Lab X1 Carbon",
        EquipmentCategory.PRINTER_3D,
        1,
        "C-16, room L0.7",
        "W4N/2024/D",
        "Multi-color AMS, only after training",
    ),
    (
        "Zestaw Raspberry Pi 5 (8 GB)",
        EquipmentCategory.ELECTRONICS,
        10,
        "C-3, room 013",
        "W4N/2024/E",
        "Case, 64 GB card, power supply, camera module",
    ),
    (
        "Zestaw Arduino Uno R4 WiFi + czujniki",
        EquipmentCategory.ELECTRONICS,
        10,
        "C-3, room 013",
        "W4N/2023/E",
        "Breadboard, 37 sensors, servo, cables",
    ),
    (
        "Zestaw STM32 Nucleo-F446RE",
        EquipmentCategory.ELECTRONICS,
        6,
        "C-3, room 013",
        "W4N/2022/E",
        "With ST-Link, for Systemy wbudowane",
    ),
    (
        "Oscyloskop Rigol DS1054Z",
        EquipmentCategory.MEASUREMENT,
        4,
        "C-3, room 013",
        "W4N/2021/O",
        "4 channels, 50 MHz, with probes",
    ),
    (
        "Multimetr Fluke 117",
        EquipmentCategory.MEASUREMENT,
        6,
        "C-3, room 013",
        "W4N/2021/O",
        "True RMS, test leads",
    ),
    (
        "Analizator stanów logicznych Saleae Logic 8",
        EquipmentCategory.MEASUREMENT,
        2,
        "C-3, room 013",
        "W4N/2023/O",
        "8 channels, USB, Logic 2 software",
    ),
    (
        "Tablet graficzny Wacom Intuos Pro M",
        EquipmentCategory.OTHER,
        3,
        "C-16, room 101",
        "W4N/2023/T",
        "For UI design classes",
    ),
    (
        "Pilot do prezentacji Logitech R500s",
        EquipmentCategory.OTHER,
        5,
        "A-1, room 001 (dział techniczny)",
        "PWR/2023/R",
        "Bluetooth + USB receiver",
    ),
]


def make_equipment() -> list[dict]:
    items = []
    for model, category, units, location, prefix, description in EQUIPMENT_MODELS:
        for unit in range(1, units + 1):
            number = f"{prefix}{len(items) + 1:03d}"
            items.append(
                {
                    "name": f"{model} #{unit:02d}" if units > 1 else model,
                    "category": category,
                    "inventory_number": number,
                    "location": location,
                    "description": description,
                }
            )
    return items


EQUIPMENT_TITLES = [
    "Projekt zespołowy - demo",
    "Nagranie wykładu",
    "Prezentacja na seminarium",
    "Laboratorium - systemy wbudowane",
    "Pomiary do sprawozdania",
    "Koło naukowe - warsztaty",
    "Hackathon",
    "Praca dyplomowa - testy",
    "Dzień otwarty wydziału",
    "Konferencja studencka",
]

EQUIPMENT_BOOKINGS_PER_DAY = 12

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


def make_equipment_bookings(items: list[Equipment], users: list[User]) -> list[Booking]:
    rng = random.Random(2027)
    today = datetime.now(LOCAL_TZ).date()
    days = weekdays(today - timedelta(days=7), 7 + DAYS_AHEAD)
    bookings = []
    for day in days:
        # Some items go out for two blocks in a row, e.g. a camera for a lecture
        pairs = rng.sample(
            [(item, index) for item in items for index in range(len(SLOTS) - 1)],
            EQUIPMENT_BOOKINGS_PER_DAY,
        )
        used: set[tuple[int, int]] = set()
        for item, index in pairs:
            length = 2 if rng.random() < 0.3 else 1
            blocks = {(item.id, index + step) for step in range(length)}
            if blocks & used:
                continue
            used |= blocks
            status = (
                BookingStatus.CANCELLED if rng.random() < 0.1 else BookingStatus.ACTIVE
            )
            bookings.append(
                Booking(
                    equipment_id=item.id,
                    user_id=rng.choice(users).id,
                    title=rng.choice(EQUIPMENT_TITLES),
                    starts_at=at(day, SLOTS[index][0]),
                    ends_at=at(day, SLOTS[index + length - 1][1]),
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
        await session.execute(
            insert(Equipment)
            .values(make_equipment())
            .on_conflict_do_nothing(index_elements=["inventory_number"])
        )
        await session.commit()

        emails = [email for email, *_ in USERS if email != "admin@example.com"]
        people = list(await session.scalars(select(User).where(User.email.in_(emails))))
        has_bookings = select(func.count()).select_from(Booking)

        if not await session.scalar(has_bookings.where(Booking.room_id.is_not(None))):
            names = [room["name"] for room in ROOMS]
            rooms = list(
                await session.scalars(select(Room).where(Room.name.in_(names)))
            )
            session.add_all(make_bookings(rooms, people))
            await session.commit()

        if not await session.scalar(
            has_bookings.where(Booking.equipment_id.is_not(None))
        ):
            numbers = [item["inventory_number"] for item in make_equipment()]
            items = list(
                await session.scalars(
                    select(Equipment).where(Equipment.inventory_number.in_(numbers))
                )
            )
            session.add_all(make_equipment_bookings(items, people))
            await session.commit()

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
