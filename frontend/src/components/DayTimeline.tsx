import type { Booking } from "../api/types.ts";
import { formatTime } from "../utils/time.ts";
import { toMinutes } from "../utils/slots.ts";

const DAY_START = 7 * 60;
const DAY_END = 21 * 60;
const HOURS = Array.from({ length: 15 }, (_, index) => 7 + index);

function localMinutes(iso: string): number {
  const date = new Date(iso);
  return date.getHours() * 60 + date.getMinutes();
}

function position(from: number, to: number) {
  const span = DAY_END - DAY_START;
  const top = Math.max(from, DAY_START) - DAY_START;
  const bottom = Math.min(to, DAY_END) - DAY_START;
  return {
    left: `${(top / span) * 100}%`,
    width: `${(Math.max(bottom - top, 0) / span) * 100}%`,
  };
}

/**
 * Bar from 7:00 to 21:00 with the bookings of one day,
 * plus the time picked in the form (if any).
 */
export default function DayTimeline({
  bookings,
  start,
  end,
}: {
  bookings: Booking[];
  start?: string;
  end?: string;
}) {
  const picked =
    start && end && toMinutes(end) > toMinutes(start)
      ? position(toMinutes(start), toMinutes(end))
      : null;

  return (
    <div className="timeline" aria-hidden="true">
      <div className="timeline-track">
        {bookings.map((booking) => (
          <div
            key={booking.id}
            className="timeline-busy"
            style={position(
              localMinutes(booking.starts_at),
              localMinutes(booking.ends_at),
            )}
            title={`${formatTime(booking.starts_at)}–${formatTime(booking.ends_at)} ${booking.title}`}
          />
        ))}
        {picked && <div className="timeline-picked" style={picked} />}
      </div>
      <div className="timeline-hours">
        {HOURS.map((hour) => (
          <span
            key={hour}
            style={{
              left: `${((hour * 60 - DAY_START) / (DAY_END - DAY_START)) * 100}%`,
            }}
          >
            {hour}
          </span>
        ))}
      </div>
    </div>
  );
}
