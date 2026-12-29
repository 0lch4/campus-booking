import { Link, useParams } from "react-router";
import type { Room } from "../api/types.ts";
import BookingPanel from "../components/BookingPanel.tsx";
import Icon from "../components/Icon.tsx";
import { useApi } from "../hooks/useApi.ts";

export default function RoomPage() {
  const { roomId = "" } = useParams();
  const validId = /^\d+$/.test(roomId);
  const room = useApi<Room>(validId ? `/rooms/${roomId}` : null);

  if (!validId) return <p>Room not found.</p>;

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
          {room.data.is_active ? (
            <BookingPanel
              kind="rooms"
              itemId={room.data.id}
              titlePlaceholder="e.g. Bazy danych - laboratorium"
            />
          ) : (
            <p className="notice">This room is not available for booking.</p>
          )}
        </>
      )}
    </>
  );
}
