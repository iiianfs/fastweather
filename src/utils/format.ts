// Open-Meteo times (with timezone=auto) are local times of the place,
// without a time zone: "2026-12-14T18:00" or "2026-12-14".
// We read them as plain text instead of `new Date(...)`, which would convert
// them to the phone's time zone and shift hours/days when they don't match.

export function formatTemp(celsius: number): string {
  return `${Math.round(celsius)}°`;
}

// A moment on the phone's clock (milliseconds since 1970) → "18:42", in the phone's format.
// Different from formatHour: this is "now" for the user, not a local time of the forecast place.
export function formatClock(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// How long ago something happened, for "Showing the forecast from 3 hours ago".
export function formatAge(timestampMs: number): string {
  const minutes = Math.max(0, Math.round((new Date().getTime() - timestampMs) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

// "2026-12-14T18:00" → "18:00"
export function formatHour(isoLocal: string): string {
  return isoLocal.slice(11, 16);
}

// "2026-12-14" → "Mon" (in the phone's language)
export function formatWeekday(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  // new Date(y, m, d) builds a date at local midnight, so the weekday is right.
  // (new Date("2026-12-14") would be UTC midnight: the previous day in the Americas.)
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}
