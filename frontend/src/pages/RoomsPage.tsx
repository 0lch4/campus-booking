import { useState } from "react";
import { Link } from "react-router";
import type { Room } from "../api/types.ts";
import Icon from "../components/Icon.tsx";
import PageHeader from "../components/PageHeader.tsx";
import { useApi } from "../hooks/useApi.ts";

function groupByBuilding(rooms: Room[]): [string, Room[]][] {
  const groups = new Map<string, Room[]>();
  for (const room of rooms) {
    groups.set(room.building, [...(groups.get(room.building) ?? []), room]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

export default function RoomsPage() {
  const [minCapacity, setMinCapacity] = useState("");
  const [search, setSearch] = useState("");
  const capacity = Number.parseInt(minCapacity, 10);
  const path = capacity > 0 ? `/rooms?min_capacity=${capacity}` : "/rooms";
  const { data: rooms, error, loading } = useApi<Room[]>(path);

  const query = search.trim().toLowerCase();
  const shown = rooms?.filter((room) =>
    [room.name, room.building, room.description ?? ""].some((text) =>
      text.toLowerCase().includes(query),
    ),
  );

  return (
    <>
      <PageHeader
        title="Rooms"
        subtitle="Pick a room to see its day and book a slot."
      />
      <div className="toolbar">
        <label className="search">
          <Icon name="search" />
          <span className="sr-only">Search</span>
          <input
            type="search"
            placeholder="Search by room, building or equipment"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="filter">
          <Icon name="users" />
          Min. capacity
          <input
            type="number"
            min={1}
            value={minCapacity}
            onChange={(event) => setMinCapacity(event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {loading && !rooms && <p className="muted">Loading…</p>}
      {shown && shown.length === 0 && (
        <div className="empty">
          <Icon name="search" size={28} />
          <p>No rooms match.</p>
        </div>
      )}
      {shown &&
        groupByBuilding(shown).map(([building, list]) => (
          <section key={building} className="group">
            <h2 className="group-title">
              <Icon name="building" />
              Building {building}
              <span className="count">{list.length}</span>
            </h2>
            <ul className="cards">
              {list.map((room) => (
                <li key={room.id} className="card tile">
                  <div className="tile-head">
                    <h3>{room.name}</h3>
                    <span className="chip">
                      <Icon name="users" size={14} />
                      {room.capacity}
                    </span>
                  </div>
                  <p className="muted">
                    Building {room.building} · {room.capacity} seats
                  </p>
                  {room.description && (
                    <p className="tile-text">{room.description}</p>
                  )}
                  <Link to={`/rooms/${room.id}`} className="button">
                    Book
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}
