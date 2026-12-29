from tests.conftest import auth

NEW_ROOM = {"name": "B-201", "building": "B", "capacity": 30}


async def test_rooms_need_login(client, room):
    assert (await client.get("/rooms")).status_code == 401
    assert (await client.get(f"/rooms/{room.id}")).status_code == 401


async def test_list_and_get_rooms(client, user, room):
    res = await client.get("/rooms", headers=auth(user))
    assert res.status_code == 200
    assert [r["name"] for r in res.json()] == ["A-101"]

    res = await client.get(f"/rooms/{room.id}", headers=auth(user))
    assert res.status_code == 200
    assert res.json()["capacity"] == 20

    assert (await client.get("/rooms/999", headers=auth(user))).status_code == 404


async def test_filter_by_capacity(client, user, room):
    res = await client.get("/rooms?min_capacity=21", headers=auth(user))
    assert res.json() == []
    res = await client.get("/rooms?min_capacity=20", headers=auth(user))
    assert len(res.json()) == 1


async def test_user_cant_change_rooms(client, user, room):
    headers = auth(user)
    assert (
        await client.post("/rooms", json=NEW_ROOM, headers=headers)
    ).status_code == 403
    res = await client.patch(f"/rooms/{room.id}", json={"capacity": 5}, headers=headers)
    assert res.status_code == 403
    assert (
        await client.delete(f"/rooms/{room.id}", headers=headers)
    ).status_code == 403


async def test_admin_crud(client, admin):
    headers = auth(admin)
    res = await client.post("/rooms", json=NEW_ROOM, headers=headers)
    assert res.status_code == 201
    room_id = res.json()["id"]

    res = await client.patch(f"/rooms/{room_id}", json={"capacity": 5}, headers=headers)
    assert res.status_code == 200
    assert res.json()["capacity"] == 5

    assert (
        await client.delete(f"/rooms/{room_id}", headers=headers)
    ).status_code == 204
    # Deactivated room is hidden from the list but can still be opened
    assert (await client.get("/rooms", headers=headers)).json() == []
    res = await client.get(f"/rooms/{room_id}", headers=headers)
    assert res.json()["is_active"] is False

    res = await client.patch(
        f"/rooms/{room_id}", json={"is_active": True}, headers=headers
    )
    assert res.json()["is_active"] is True


async def test_room_name_taken(client, admin, room):
    res = await client.post(
        "/rooms", json={**NEW_ROOM, "name": "A-101"}, headers=auth(admin)
    )
    assert res.status_code == 409


async def test_room_validation(client, admin):
    headers = auth(admin)
    for data in ({**NEW_ROOM, "capacity": 0}, {**NEW_ROOM, "name": "  "}):
        assert (
            await client.post("/rooms", json=data, headers=headers)
        ).status_code == 422
