import { useState } from "react";
import { Link } from "react-router";
import type { Room } from "../api/types.ts";
import { useApi } from "../hooks/useApi.ts";

export default function RoomsPage() {
  const [minCapacity, setMinCapacity] = useState("");
  const capacity = Number.parseInt(minCapacity, 10);
  const path = capacity > 0 ? `/rooms?min_capacity=${capacity}` : "/rooms";
  const { data: rooms, error, loading } = useApi<Room[]>(path);

  return (
    <>
      <h1>Rooms</h1>
      <label className="filter">
        Min. capacity
        <input
          type="number"
          min={1}
          value={minCapacity}
          onChange={(event) => setMinCapacity(event.target.value)}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {loading && !rooms && <p>Loading…</p>}
      {rooms && rooms.length === 0 && <p>No rooms match.</p>}
      {rooms && rooms.length > 0 && (
        <ul className="cards">
          {rooms.map((room) => (
            <li key={room.id} className="card">
              <div>
                <h2>{room.name}</h2>
                <p className="muted">
                  Building {room.building} · {room.capacity} seats
                </p>
                {room.description && <p>{room.description}</p>}
              </div>
              <Link to={`/rooms/${room.id}`} className="button">
                Book
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
