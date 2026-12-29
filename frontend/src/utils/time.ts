// Dates in forms are the user's local time, the API gets and returns UTC (ISO 8601).

/** Today as YYYY-MM-DD in local time, the format of <input type="date">. */
export function todayDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Local date (YYYY-MM-DD) + time (HH:MM) as a Date, invalid if either is empty. */
export function localDateTime(date: string, time: string): Date {
  return new Date(`${date}T${time}`);
}

/** Start and end of a local day as ISO strings, end is the next midnight. */
export function dayRange(date: string): { from: string; to: string } {
  const start = new Date(`${date}T00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

/** YYYY-MM-DD moved by `days`, e.g. for previous / next day buttons. */
export function shiftDate(date: string, days: number): string {
  const day = new Date(`${date}T12:00`);
  day.setDate(day.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

/** Date in local time, e.g. "Mon, Dec 7, 2026", the format follows the browser language. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "09:30" in local time. */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}
