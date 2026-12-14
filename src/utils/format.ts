// Open-Meteo times (with timezone=auto) are local times of the place,
// without a time zone: "2026-12-14T18:00" or "2026-12-14".
// We read them as plain text instead of `new Date(...)`, which would convert
// them to the phone's time zone and shift hours/days when they don't match.

export function formatTemp(celsius: number): string {
  return `${Math.round(celsius)}°`;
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
