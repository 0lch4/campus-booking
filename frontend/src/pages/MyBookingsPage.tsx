import { useState } from "react";
import { Link } from "react-router";
import { api, errorText } from "../api/client.ts";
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
  // Wait for room names too, so the list doesn't flash "Room #1" first.
  // If rooms fail to load, the list is shown with the fallback names.
  const list = rooms.loading && !rooms.data ? undefined : bookings.data;
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cancel(booking: Booking) {
    const when = `${formatDate(booking.starts_at)} ${formatTime(booking.starts_at)}`;
    if (!window.confirm(`Cancel "${booking.title}" on ${when}?`)) return;
    setError(null);
    setMessage(null);
    setCancellingId(booking.id);
    try {
      await api<Booking>(`/bookings/${booking.id}/cancel`, { method: "POST" });
      setMessage(`Cancelled "${booking.title}"`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setCancellingId(null);
      // Also after an error, e.g. the booking was cancelled in another tab
      bookings.reload();
    }
  }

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
      {(error ?? bookings.error) && (
        <p className="error" role="alert">
          {error ?? bookings.error}
        </p>
      )}
      {message && (
        <p className="success" role="status">
          {message}
        </p>
      )}
      {!list && !bookings.error && <p>Loading…</p>}
      {list && list.length === 0 && (
        <p className="muted">
          {filter === "upcoming" ? "No upcoming bookings." : "No bookings yet."}{" "}
          <Link to="/">Book a room</Link>
        </p>
      )}
      {list && list.length > 0 && (
        <ul className="cards">
          {list.map((booking) => {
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
                {state === "upcoming" && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => cancel(booking)}
                  >
                    {cancellingId === booking.id ? "Cancelling…" : "Cancel"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
