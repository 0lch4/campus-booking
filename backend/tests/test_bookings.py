from datetime import UTC, datetime, timedelta

import pytest

from tests.conftest import auth

# Fixed hour tomorrow, so the times are never in the past
BASE = (datetime.now(UTC) + timedelta(days=1)).replace(
    hour=9, minute=0, second=0, microsecond=0
)


def at(hours: float) -> str:
    return (BASE + timedelta(hours=hours)).strftime("%Y-%m-%dT%H:%M:%SZ")


def booking(room_id: int, start: float, end: float) -> dict:
    return {
        "room_id": room_id,
        "title": "Lab",
        "starts_at": at(start),
        "ends_at": at(end),
    }


async def book(client, user, room_id, start, end):
    return await client.post(
        "/bookings", json=booking(room_id, start, end), headers=auth(user)
    )


async def test_create_booking(client, user, room):
    res = await book(client, user, room.id, 0, 1)
    assert res.status_code == 201
    body = res.json()
    assert body["status"] == "active"
    assert body["user_id"] == user.id


async def test_booking_needs_login(client, room):
    assert (
        await client.post("/bookings", json=booking(room.id, 0, 1))
    ).status_code == 401


@pytest.mark.parametrize(
    ("start", "end"),
    [(0, 1), (0.5, 1.5), (-0.5, 0.5), (0.25, 0.75), (-1, 2)],
)
async def test_overlap_is_rejected(client, user, other_user, room, start, end):
    assert (await book(client, user, room.id, 0, 1)).status_code == 201
    res = await book(client, other_user, room.id, start, end)
    assert res.status_code == 409


async def test_touching_bookings_are_ok(client, user, room):
    assert (await book(client, user, room.id, 0, 1)).status_code == 201
    assert (await book(client, user, room.id, 1, 2)).status_code == 201
    assert (await book(client, user, room.id, -1, 0)).status_code == 201


async def test_same_time_other_room_is_ok(client, user, admin, room):
    res = await client.post(
        "/rooms",
        json={"name": "B-1", "building": "B", "capacity": 5},
        headers=auth(admin),
    )
    other_room = res.json()["id"]
    assert (await book(client, user, room.id, 0, 1)).status_code == 201
    assert (await book(client, user, other_room, 0, 1)).status_code == 201


async def test_cancelled_frees_the_slot(client, user, other_user, room):
    booking_id = (await book(client, user, room.id, 0, 1)).json()["id"]
    res = await client.post(f"/bookings/{booking_id}/cancel", headers=auth(user))
    assert res.status_code == 200
    assert res.json()["status"] == "cancelled"
    assert (await book(client, other_user, room.id, 0, 1)).status_code == 201


async def test_invalid_times(client, user, room):
    headers = auth(user)
    past = {**booking(room.id, 0, 1), "starts_at": "2020-01-01T09:00:00Z"}
    no_tz = {**booking(room.id, 0, 1), "starts_at": at(0).removesuffix("Z")}
    for data in (booking(room.id, 1, 0), booking(room.id, 1, 1), past, no_tz):
        assert (
            await client.post("/bookings", json=data, headers=headers)
        ).status_code == 422


async def test_unknown_or_inactive_room(client, user, admin, room):
    assert (await book(client, user, 999, 0, 1)).status_code == 404
    await client.delete(f"/rooms/{room.id}", headers=auth(admin))
    assert (await book(client, user, room.id, 0, 1)).status_code == 404


async def test_my_bookings(client, user, other_user, room):
    await book(client, user, room.id, 2, 3)
    first = (await book(client, user, room.id, 0, 1)).json()["id"]
    await book(client, other_user, room.id, 4, 5)
    await client.post(f"/bookings/{first}/cancel", headers=auth(user))

    res = await client.get("/bookings/me", headers=auth(user))
    assert [b["starts_at"] for b in res.json()] == [at(0), at(2)]

    res = await client.get("/bookings/me?upcoming=true", headers=auth(user))
    assert [b["starts_at"] for b in res.json()] == [at(2)]


async def test_cancel_rules(client, user, other_user, admin, room):
    booking_id = (await book(client, user, room.id, 0, 1)).json()["id"]
    url = f"/bookings/{booking_id}/cancel"
    assert (await client.post(url, headers=auth(other_user))).status_code == 403
    assert (await client.post(url, headers=auth(admin))).status_code == 200
    assert (await client.post(url, headers=auth(user))).status_code == 409
    assert (
        await client.post("/bookings/999/cancel", headers=auth(user))
    ).status_code == 404


async def test_room_bookings_in_range(client, user, room):
    await book(client, user, room.id, 0, 1)
    await book(client, user, room.id, 3, 4)
    cancelled = (await book(client, user, room.id, 1, 2)).json()["id"]
    await client.post(f"/bookings/{cancelled}/cancel", headers=auth(user))

    url = f"/rooms/{room.id}/bookings"
    res = await client.get(
        url, params={"from": at(0.5), "to": at(3.5)}, headers=auth(user)
    )
    assert res.status_code == 200
    assert [b["starts_at"] for b in res.json()] == [at(0), at(3)]

    # Range ending exactly when a booking starts doesn't include it
    res = await client.get(
        url, params={"from": at(-1), "to": at(0)}, headers=auth(user)
    )
    assert res.json() == []


async def test_room_bookings_validation(client, user, room):
    url = f"/rooms/{room.id}/bookings"
    headers = auth(user)
    bad = [
        {"from": at(1), "to": at(0)},
        {"from": at(0).removesuffix("Z"), "to": at(1)},
        {"from": at(0)},
    ]
    for params in bad:
        assert (
            await client.get(url, params=params, headers=headers)
        ).status_code == 422
    res = await client.get(
        "/rooms/999/bookings", params={"from": at(0), "to": at(1)}, headers=headers
    )
    assert res.status_code == 404
