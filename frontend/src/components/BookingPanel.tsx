import { useState, type FormEvent } from "react";
import { api, errorText } from "../api/client.ts";
import type { Booking } from "../api/types.ts";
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
import DayTimeline from "./DayTimeline.tsx";
import Icon from "./Icon.tsx";

type Kind = "rooms" | "equipment";

/** Bookings of one day + form to book a room or an item. */
export default function BookingPanel({
  kind,
  itemId,
  titlePlaceholder,
}: {
  kind: Kind;
  itemId: number;
  titlePlaceholder: string;
}) {
  const [date, setDate] = useState(todayDate);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("09:15");
  const [end, setEnd] = useState("11:00");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  let bookingsPath: string | null = null;
  if (date) {
    const query = new URLSearchParams(dayRange(date));
    bookingsPath = `/${kind}/${itemId}/bookings?${query}`;
  }
  const bookings = useApi<Booking[]>(bookingsPath);
  const today = todayDate();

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
          [kind === "rooms" ? "room_id" : "equipment_id"]: itemId,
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
            <input
              type="date"
              aria-label="Day"
              min={today}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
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
          <p className="muted day-label">{formatDate(`${date}T12:00`)}</p>
        )}
        <DayTimeline bookings={bookings.data ?? []} start={start} end={end} />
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
                  {formatTime(booking.starts_at)}–{formatTime(booking.ends_at)}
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
              placeholder={titlePlaceholder}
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
                  aria-pressed={start === block.start && end === block.end}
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
  );
}
