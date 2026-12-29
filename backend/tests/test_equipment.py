from tests.conftest import auth
from tests.test_bookings import at

NEW_ITEM = {
    "name": "Projector Epson EB-L630U #1",
    "category": "projector",
    "inventory_number": "INV-0100",
    "location": "A-1, room 323",
}


def booking(item_id: int, start: float, end: float) -> dict:
    return {
        "equipment_id": item_id,
        "title": "Lecture",
        "starts_at": at(start),
        "ends_at": at(end),
    }


async def test_equipment_needs_login(client, item):
    assert (await client.get("/equipment")).status_code == 401


async def test_list_and_filter(client, user, admin, item):
    await client.post("/equipment", json=NEW_ITEM, headers=auth(admin))

    res = await client.get("/equipment", headers=auth(user))
    assert [i["category"] for i in res.json()] == ["laptop", "projector"]

    res = await client.get("/equipment?category=projector", headers=auth(user))
    assert [i["name"] for i in res.json()] == [NEW_ITEM["name"]]

    res = await client.get("/equipment?category=boat", headers=auth(user))
    assert res.status_code == 422


async def test_user_cant_change_equipment(client, user, item):
    headers = auth(user)
    res = await client.post("/equipment", json=NEW_ITEM, headers=headers)
    assert res.status_code == 403
    res = await client.patch(f"/equipment/{item.id}", json={}, headers=headers)
    assert res.status_code == 403
    res = await client.delete(f"/equipment/{item.id}", headers=headers)
    assert res.status_code == 403
    res = await client.get("/equipment?include_inactive=true", headers=headers)
    assert res.status_code == 403


async def test_admin_crud(client, admin, item):
    headers = auth(admin)
    res = await client.post("/equipment", json=NEW_ITEM, headers=headers)
    assert res.status_code == 201
    new_id = res.json()["id"]

    res = await client.patch(
        f"/equipment/{new_id}", json={"location": "D-1, room 118a"}, headers=headers
    )
    assert res.json()["location"] == "D-1, room 118a"

    res = await client.delete(f"/equipment/{new_id}", headers=headers)
    assert res.status_code == 204
    res = await client.get("/equipment", headers=headers)
    assert [i["id"] for i in res.json()] == [item.id]
    res = await client.get("/equipment?include_inactive=true", headers=headers)
    assert len(res.json()) == 2


async def test_unique_name_and_inventory_number(client, admin, item):
    headers = auth(admin)
    for field, value in (("name", item.name), ("inventory_number", "INV-0001")):
        data = {**NEW_ITEM, field: value}
        res = await client.post("/equipment", json=data, headers=headers)
        assert res.status_code == 409


async def test_book_equipment(client, user, other_user, item):
    res = await client.post(
        "/bookings", json=booking(item.id, 0, 2), headers=auth(user)
    )
    assert res.status_code == 201
    assert res.json()["equipment_id"] == item.id
    assert res.json()["room_id"] is None

    res = await client.post(
        "/bookings", json=booking(item.id, 1, 3), headers=auth(other_user)
    )
    assert res.status_code == 409
    assert res.json()["detail"] == "Equipment already booked for this time"

    # Touching is fine, like with rooms
    res = await client.post(
        "/bookings", json=booking(item.id, 2, 3), headers=auth(other_user)
    )
    assert res.status_code == 201


async def test_room_and_item_at_same_time(client, user, room, item):
    room_booking = {**booking(item.id, 0, 1), "equipment_id": None, "room_id": room.id}
    assert (
        await client.post("/bookings", json=room_booking, headers=auth(user))
    ).status_code == 201
    assert (
        await client.post("/bookings", json=booking(item.id, 0, 1), headers=auth(user))
    ).status_code == 201


async def test_room_xor_equipment(client, user, room, item):
    both = {**booking(item.id, 0, 1), "room_id": room.id}
    neither = {**booking(item.id, 0, 1), "equipment_id": None}
    for data in (both, neither):
        res = await client.post("/bookings", json=data, headers=auth(user))
        assert res.status_code == 422


async def test_inactive_or_unknown_item(client, user, admin, item):
    res = await client.post("/bookings", json=booking(999, 0, 1), headers=auth(user))
    assert res.status_code == 404
    await client.delete(f"/equipment/{item.id}", headers=auth(admin))
    res = await client.post(
        "/bookings", json=booking(item.id, 0, 1), headers=auth(user)
    )
    assert res.status_code == 404
    assert res.json()["detail"] == "Equipment not found"


async def test_item_bookings_in_range(client, user, item):
    await client.post("/bookings", json=booking(item.id, 0, 1), headers=auth(user))
    await client.post("/bookings", json=booking(item.id, 3, 4), headers=auth(user))

    url = f"/equipment/{item.id}/bookings"
    res = await client.get(
        url, params={"from": at(0.5), "to": at(2)}, headers=auth(user)
    )
    assert [b["starts_at"] for b in res.json()] == [at(0)]

    res = await client.get(url, params={"from": at(1), "to": at(0)}, headers=auth(user))
    assert res.status_code == 422
