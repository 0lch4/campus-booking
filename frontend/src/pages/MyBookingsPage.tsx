import { useState } from "react";
import { Link } from "react-router";
import type { Booking, Room } from "../api/types.ts";
import { useApi } from "../hooks/useApi.ts";
import { formatDate, formatTime } from "../utils/time.ts";

type Filter = "upcoming" | "all";

function bookingState(booking: Booking): "upcoming" | "past" | "cancelled" {
  if (booking.status === "cancelled") return "cancelled";
  if (new Date(booking.ends_at) <= new Date()) return "past";
  return "upcoming";
}

export default function MyBookingsPage() {
  const [filter, setFilter] = useState<Filter>("upcoming");
  const bookings = useApi<Booking[]>(
    filter === "upcoming" ? "/bookings/me?upcoming=true" : "/bookings/me",
  );
  // Only active rooms are listed, bookings of other rooms fall back to the id
  const rooms = useApi<Room[]>("/rooms");
  const roomNames = new Map(
    rooms.data?.map((room) => [room.id, room.name] as const),
  );

  return (
    <>
      <h1>My bookings</h1>
      <div className="tabs" role="group" aria-label="Show bookings">
        <button
          type="button"
          aria-pressed={filter === "upcoming"}
          onClick={() => setFilter("upcoming")}
        >
          Upcoming
        </button>
        <button
          type="button"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
        >
          All
        </button>
      </div>
      {bookings.error && (
        <p className="error" role="alert">
          {bookings.error}
        </p>
      )}
      {bookings.loading && !bookings.data && <p>Loading…</p>}
      {bookings.data && bookings.data.length === 0 && (
        <p className="muted">
          {filter === "upcoming" ? "No upcoming bookings." : "No bookings yet."}{" "}
          <Link to="/">Book a room</Link>
        </p>
      )}
      {bookings.data && bookings.data.length > 0 && (
        <ul className="cards">
          {bookings.data.map((booking) => {
            const state = bookingState(booking);
            return (
              <li
                key={booking.id}
                className={state === "upcoming" ? "card" : "card inactive"}
              >
                <div>
                  <h2>{booking.title}</h2>
                  <p>
                    {formatDate(booking.starts_at)},{" "}
                    {formatTime(booking.starts_at)}–
                    {formatTime(booking.ends_at)} ·{" "}
                    <Link to={`/rooms/${booking.room_id}`}>
                      {roomNames.get(booking.room_id) ??
                        `Room #${booking.room_id}`}
                    </Link>
                  </p>
                  {state !== "upcoming" && (
                    <p className="muted">
                      {state === "cancelled" ? "Cancelled" : "Past"}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
