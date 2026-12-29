from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import settings
from tests.conftest import auth

REGISTER = {"email": "New@Test.com", "password": "password123", "full_name": "New"}


async def test_register_and_login(client):
    res = await client.post("/auth/register", json=REGISTER)
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "new@test.com"
    assert body["role"] == "user"
    assert "password_hash" not in body

    res = await client.post(
        "/auth/login", json={"email": "new@test.com", "password": "password123"}
    )
    assert res.status_code == 200
    token = res.json()["access_token"]

    res = await client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    assert res.json()["email"] == "new@test.com"


async def test_register_ignores_role(client):
    res = await client.post("/auth/register", json={**REGISTER, "role": "admin"})
    assert res.status_code == 201
    assert res.json()["role"] == "user"


async def test_register_duplicate_email(client):
    assert (await client.post("/auth/register", json=REGISTER)).status_code == 201
    res = await client.post(
        "/auth/register", json={**REGISTER, "email": "new@test.com"}
    )
    assert res.status_code == 409


async def test_register_validation(client):
    short = {**REGISTER, "password": "short"}
    too_long = {**REGISTER, "password": "ą" * 37}
    bad_email = {**REGISTER, "email": "not-an-email"}
    for data in (short, too_long, bad_email):
        assert (await client.post("/auth/register", json=data)).status_code == 422


async def test_login_wrong_password(client, user):
    res = await client.post(
        "/auth/login", json={"email": user.email, "password": "wrong-password"}
    )
    assert res.status_code == 401


async def test_login_unknown_email(client):
    res = await client.post(
        "/auth/login", json={"email": "nobody@test.com", "password": "password123"}
    )
    assert res.status_code == 401


async def test_me_without_token(client):
    assert (await client.get("/auth/me")).status_code == 401


async def test_me_with_valid_token(client, user):
    res = await client.get("/auth/me", headers=auth(user))
    assert res.status_code == 200
    assert res.json()["id"] == user.id


def bearer(payload: dict, secret: str = settings.jwt_secret) -> dict[str, str]:
    token = jwt.encode(payload, secret, algorithm="HS256")
    return {"Authorization": f"Bearer {token}"}


async def test_me_rejects_bad_tokens(client, user):
    future = datetime.now(UTC) + timedelta(minutes=5)
    past = datetime.now(UTC) - timedelta(minutes=5)
    bad = [
        {"Authorization": "Bearer garbage"},
        bearer({"sub": str(user.id), "exp": past}),
        bearer({"sub": str(user.id), "exp": future}, secret="x" * 32),
        bearer({"sub": str(user.id)}),
        bearer({"exp": future}),
        bearer({"sub": "999", "exp": future}),
    ]
    for headers in bad:
        assert (await client.get("/auth/me", headers=headers)).status_code == 401
