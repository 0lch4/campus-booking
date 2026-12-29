import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { api, errorText } from "../api/client.ts";
import type { Booking, Room } from "../api/types.ts";
import { useApi } from "../hooks/useApi.ts";
import {
  dayRange,
  formatTime,
  localDateTime,
  todayDate,
} from "../utils/time.ts";

export default function RoomPage() {
  const { roomId = "" } = useParams();
  const validId = /^\d+$/.test(roomId);
  const room = useApi<Room>(validId ? `/rooms/${roomId}` : null);

  const [date, setDate] = useState(todayDate);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  let bookingsPath: string | null = null;
  if (room.data?.is_active && date) {
    const { from, to } = dayRange(date);
    const query = new URLSearchParams({ from, to });
    bookingsPath = `/rooms/${roomId}/bookings?${query}`;
  }
  const bookings = useApi<Booking[]>(bookingsPath);

  if (!validId) return <p>Room not found.</p>;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const startsAt = localDateTime(date, start);
    const endsAt = localDateTime(date, end);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      setError("Pick a date, start and end time");
      return;
    }
    if (endsAt <= startsAt) {
      setError("End time must be after start time");
      return;
    }
    setPending(true);
    try {
      const booking = await api<Booking>("/bookings", {
        method: "POST",
        body: {
          room_id: Number(roomId),
          title,
          starts_at: startsAt.toISOString(),
          ends_at: endsAt.toISOString(),
        },
      });
      setMessage(
        `Booked ${formatTime(booking.starts_at)}–${formatTime(booking.ends_at)}`,
      );
      setTitle("");
      bookings.reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <p className="back">
        <Link to="/">← All rooms</Link>
      </p>
      {room.error && (
        <p className="error" role="alert">
          {room.error}
        </p>
      )}
      {room.loading && <p>Loading…</p>}
      {room.data && (
        <>
          <div className="room-header">
            <h1>{room.data.name}</h1>
            <p className="muted">
              Building {room.data.building} · {room.data.capacity} seats
            </p>
            {room.data.description && <p>{room.data.description}</p>}
          </div>

          {!room.data.is_active ? (
            <p>This room is not available for booking.</p>
          ) : (
            <div className="room-layout">
              <section>
                <h2>Bookings</h2>
                <label className="filter">
                  Day
                  <input
                    type="date"
                    min={todayDate()}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                  />
                </label>
                {bookings.error && (
                  <p className="error" role="alert">
                    {bookings.error}
                  </p>
                )}
                {bookings.loading && !bookings.data && <p>Loading…</p>}
                {bookings.data && bookings.data.length === 0 && (
                  <p className="muted">No bookings on this day.</p>
                )}
                {bookings.data && bookings.data.length > 0 && (
                  <ul className="slots">
                    {bookings.data.map((booking) => (
                      <li key={booking.id}>
                        <strong>
                          {formatTime(booking.starts_at)}–
                          {formatTime(booking.ends_at)}
                        </strong>{" "}
                        {booking.title}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h2>New booking</h2>
                <form className="form" onSubmit={handleSubmit}>
                  <label>
                    Title
                    <input
                      required
                      maxLength={200}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                    />
                  </label>
                  <label>
                    Start
                    <input
                      type="time"
                      required
                      value={start}
                      onChange={(event) => setStart(event.target.value)}
                    />
                  </label>
                  <label>
                    End
                    <input
                      type="time"
                      required
                      value={end}
                      onChange={(event) => setEnd(event.target.value)}
                    />
                  </label>
                  {error && (
                    <p className="error" role="alert">
                      {error}
                    </p>
                  )}
                  {message && (
                    <p className="success" role="status">
                      {message}
                    </p>
                  )}
                  <button type="submit" disabled={pending}>
                    {pending ? "Booking…" : "Book"}
                  </button>
                </form>
              </section>
            </div>
          )}
        </>
      )}
    </>
  );
}
