/** Class blocks used at PWr, the booking form offers them as shortcuts. */
export const CLASS_BLOCKS = [
  { start: "07:30", end: "09:00" },
  { start: "09:15", end: "11:00" },
  { start: "11:15", end: "13:00" },
  { start: "13:15", end: "15:00" },
  { start: "15:15", end: "16:55" },
  { start: "17:05", end: "18:45" },
  { start: "18:55", end: "20:35" },
] as const;

/** "09:15" -> minutes since midnight. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
