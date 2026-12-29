import asyncio
import os
from collections.abc import AsyncIterator
from pathlib import Path

# Tests always run on a separate db, so the dev data is never truncated.
# Has to be set before app is imported, settings are read on import.
os.environ["POSTGRES_DB"] = os.environ.get("TEST_POSTGRES_DB", "campus_booking_test")
os.environ.setdefault("POSTGRES_USER", "campus")
os.environ.setdefault("POSTGRES_PASSWORD", "campus")
os.environ.setdefault("POSTGRES_HOST", "localhost")
os.environ.setdefault("JWT_SECRET", "test-secret-test-secret-test-secret")

import asyncpg  # noqa: E402
import pytest  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from httpx import ASGITransport, AsyncClient  # noqa: E402
from sqlalchemy import pool, text  # noqa: E402
from sqlalchemy.ext.asyncio import (  # noqa: E402
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.api.deps import get_db  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import create_access_token, hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Equipment, EquipmentCategory, Room, User, UserRole  # noqa: E402

BACKEND_DIR = Path(__file__).resolve().parent.parent


async def create_test_db() -> None:
    conn = await asyncpg.connect(
        user=settings.postgres_user,
        password=settings.postgres_password,
        host=settings.postgres_host,
        port=settings.postgres_port,
        database="postgres",
    )
    try:
        exists = await conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1", settings.postgres_db
        )
        if not exists:
            await conn.execute(f'CREATE DATABASE "{settings.postgres_db}"')
    finally:
        await conn.close()


@pytest.fixture(scope="session", autouse=True)
def migrated_db() -> None:
    asyncio.run(create_test_db())
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    command.upgrade(config, "head")


@pytest.fixture
async def session_maker() -> AsyncIterator[async_sessionmaker[AsyncSession]]:
    # NullPool, every test runs in its own event loop
    engine = create_async_engine(settings.database_url, poolclass=pool.NullPool)
    yield async_sessionmaker(engine, expire_on_commit=False)
    async with engine.begin() as conn:
        await conn.execute(
            text("TRUNCATE bookings, equipment, rooms, users RESTART IDENTITY CASCADE")
        )
    await engine.dispose()


@pytest.fixture
async def client(session_maker) -> AsyncIterator[AsyncClient]:
    async def override_get_db() -> AsyncIterator[AsyncSession]:
        async with session_maker() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test/api") as ac:
        yield ac
    app.dependency_overrides.clear()


async def add_user(session_maker, email: str, role: UserRole) -> User:
    async with session_maker() as session:
        user = User(
            email=email,
            password_hash=hash_password("password123"),
            full_name=email.split("@")[0],
            role=role,
        )
        session.add(user)
        await session.commit()
        return user


def auth(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


@pytest.fixture
async def user(session_maker) -> User:
    return await add_user(session_maker, "user@test.com", UserRole.USER)


@pytest.fixture
async def other_user(session_maker) -> User:
    return await add_user(session_maker, "other@test.com", UserRole.USER)


@pytest.fixture
async def admin(session_maker) -> User:
    return await add_user(session_maker, "admin@test.com", UserRole.ADMIN)


@pytest.fixture
async def room(session_maker) -> Room:
    async with session_maker() as session:
        room = Room(name="A-101", building="A", capacity=20)
        session.add(room)
        await session.commit()
        return room


@pytest.fixture
async def item(session_maker) -> Equipment:
    async with session_maker() as session:
        item = Equipment(
            name="Laptop Dell Latitude 5440 #1",
            category=EquipmentCategory.LAPTOP,
            inventory_number="INV-0001",
            location="C-16, room 101",
        )
        session.add(item)
        await session.commit()
        return item
