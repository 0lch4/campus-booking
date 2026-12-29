import { useState } from "react";
import { Link } from "react-router";
import { api, errorText } from "../api/client.ts";
import type { Booking, Equipment, Room } from "../api/types.ts";
import Icon from "../components/Icon.tsx";
import PageHeader from "../components/PageHeader.tsx";
import { useApi } from "../hooks/useApi.ts";
import { category } from "../utils/equipment.ts";
import { formatDate, formatTime } from "../utils/time.ts";

type Filter = "upcoming" | "all";
type State = "upcoming" | "past" | "cancelled";

const STATE_LABEL: Record<State, string> = {
  upcoming: "Upcoming",
  past: "Past",
  cancelled: "Cancelled",
};

function bookingState(booking: Booking): State {
  if (booking.status === "cancelled") return "cancelled";
  if (new Date(booking.ends_at) <= new Date()) return "past";
  return "upcoming";
}

/** Bookings grouped by local day, in the order they come. */
function groupByDay(bookings: Booking[]): [string, Booking[]][] {
  const groups = new Map<string, Booking[]>();
  for (const booking of bookings) {
    const day = formatDate(booking.starts_at);
    groups.set(day, [...(groups.get(day) ?? []), booking]);
  }
  return [...groups];
}

function BookedThing({
  booking,
  roomNames,
  itemsById,
}: {
  booking: Booking;
  roomNames: Map<number, string>;
  itemsById: Map<number, Equipment>;
}) {
  if (booking.equipment_id !== null) {
    const item = itemsById.get(booking.equipment_id);
    return (
      <p className="muted">
        <Icon name={item ? category(item.category).icon : "box"} size={14} />
        <Link to={`/equipment/${booking.equipment_id}`}>
          {item?.name ?? `Equipment #${booking.equipment_id}`}
        </Link>
        {item && <span className="agenda-extra">{item.location}</span>}
      </p>
    );
  }
  return (
    <p className="muted">
      <Icon name="pin" size={14} />
      <Link to={`/rooms/${booking.room_id}`}>
        {(booking.room_id !== null && roomNames.get(booking.room_id)) ||
          `Room #${booking.room_id}`}
      </Link>
    </p>
  );
}

export default function MyBookingsPage() {
  const [filter, setFilter] = useState<Filter>("upcoming");
  const bookings = useApi<Booking[]>(
    filter === "upcoming" ? "/bookings/me?upcoming=true" : "/bookings/me",
  );
  // Only active rooms / items are listed, others fall back to the id
  const rooms = useApi<Room[]>("/rooms");
  const items = useApi<Equipment[]>("/equipment");
  const roomNames = new Map(
    rooms.data?.map((room) => [room.id, room.name] as const),
  );
  const itemsById = new Map(
    items.data?.map((item) => [item.id, item] as const),
  );
  // Wait for names too, so the list doesn't flash "Room #1" first.
  // If they fail to load, the list is shown with the fallback names.
  const namesLoading =
    (rooms.loading && !rooms.data) || (items.loading && !items.data);
  const list = namesLoading ? undefined : bookings.data;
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
      <PageHeader title="My bookings" subtitle="Your reservations by day.">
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
      </PageHeader>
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
      {!list && !bookings.error && <p className="muted">Loading…</p>}
      {list && list.length === 0 && (
        <div className="empty">
          <Icon name="calendar" size={28} />
          <p>
            {filter === "upcoming"
              ? "No upcoming bookings."
              : "No bookings yet."}{" "}
            <Link to="/">Book a room</Link> or{" "}
            <Link to="/equipment">equipment</Link>
          </p>
        </div>
      )}
      {list &&
        groupByDay(list).map(([day, dayBookings]) => (
          <section key={day} className="group">
            <h2 className="group-title">
              <Icon name="calendar" />
              {day}
            </h2>
            <ul className="agenda">
              {dayBookings.map((booking) => {
                const state = bookingState(booking);
                return (
                  <li key={booking.id} className={`agenda-item ${state}`}>
                    <div className="agenda-time">
                      <strong>{formatTime(booking.starts_at)}</strong>
                      <span>{formatTime(booking.ends_at)}</span>
                    </div>
                    <div className="agenda-body">
                      <h3>{booking.title}</h3>
                      <BookedThing
                        booking={booking}
                        roomNames={roomNames}
                        itemsById={itemsById}
                      />
                    </div>
                    {state === "upcoming" ? (
                      <button
                        type="button"
                        className="danger-button"
                        disabled={cancellingId === booking.id}
                        onClick={() => cancel(booking)}
                      >
                        {cancellingId === booking.id ? "Cancelling…" : "Cancel"}
                      </button>
                    ) : (
                      <span className={`badge ${state}`}>
                        {STATE_LABEL[state]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
    </>
  );
}
