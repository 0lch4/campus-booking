import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { api, errorText } from "../api/client.ts";
import type { Booking, Room } from "../api/types.ts";
import DayTimeline from "../components/DayTimeline.tsx";
import Icon from "../components/Icon.tsx";
import { useApi } from "../hooks/useApi.ts";
import { CLASS_BLOCKS } from "../utils/slots.ts";
import {
  dayRange,
  formatDate,
  formatTime,
  localDateTime,
  shiftDate,
  todayDate,
} from "../utils/time.ts";

export default function RoomPage() {
  const { roomId = "" } = useParams();
  const validId = /^\d+$/.test(roomId);
  const room = useApi<Room>(validId ? `/rooms/${roomId}` : null);

  const [date, setDate] = useState(todayDate);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("09:15");
  const [end, setEnd] = useState("11:00");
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

  const today = todayDate();

  return (
    <>
      <p className="back">
        <Link to="/">
          <Icon name="left" size={16} />
          All rooms
        </Link>
      </p>
      {room.error && (
        <p className="error" role="alert">
          {room.error}
        </p>
      )}
      {room.loading && <p className="muted">Loading…</p>}
      {room.data && (
        <>
          <div className="hero">
            <div>
              <h1>{room.data.name}</h1>
              {room.data.description && <p>{room.data.description}</p>}
            </div>
            <div className="hero-stats">
              <span className="stat">
                <Icon name="building" />
                {room.data.building}
              </span>
              <span className="stat">
                <Icon name="users" />
                {room.data.capacity} seats
              </span>
            </div>
          </div>

          {!room.data.is_active ? (
            <p className="notice">This room is not available for booking.</p>
          ) : (
            <div className="room-layout">
              <section className="panel">
                <div className="panel-head">
                  <h2>Bookings</h2>
                  <div className="day-picker">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Previous day"
                      disabled={date <= today}
                      onClick={() => setDate(shiftDate(date, -1))}
                    >
                      <Icon name="left" />
                    </button>
                    <label className="filter">
                      <span className="sr-only">Day</span>
                      <input
                        type="date"
                        aria-label="Day"
                        min={today}
                        value={date}
                        onChange={(event) => setDate(event.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Next day"
                      onClick={() => setDate(shiftDate(date || today, 1))}
                    >
                      <Icon name="right" />
                    </button>
                  </div>
                </div>
                {date && (
                  <p className="muted day-label">
                    {formatDate(`${date}T12:00`)}
                  </p>
                )}
                <DayTimeline
                  bookings={bookings.data ?? []}
                  start={start}
                  end={end}
                />
                {bookings.error && (
                  <p className="error" role="alert">
                    {bookings.error}
                  </p>
                )}
                {bookings.loading && !bookings.data && (
                  <p className="muted">Loading…</p>
                )}
                {bookings.data && bookings.data.length === 0 && (
                  <p className="empty-inline">
                    <Icon name="check" />
                    No bookings on this day.
                  </p>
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

              <section className="panel">
                <h2>New booking</h2>
                <form className="form" onSubmit={handleSubmit}>
                  <label>
                    Title
                    <input
                      required
                      maxLength={200}
                      placeholder="e.g. Bazy danych - laboratorium"
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                    />
                  </label>
                  <div>
                    <p className="field-label">Class block</p>
                    <div className="blocks">
                      {CLASS_BLOCKS.map((block) => (
                        <button
                          key={block.start}
                          type="button"
                          className="block"
                          aria-pressed={
                            start === block.start && end === block.end
                          }
                          onClick={() => {
                            setStart(block.start);
                            setEnd(block.end);
                          }}
                        >
                          {block.start}–{block.end}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="row">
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
                  </div>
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
