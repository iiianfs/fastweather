// Moon phase, calculated on the phone: no request needed.
//
// The moon goes from new to full and back to new every synodic month (≈ 29.53 days).
// Knowing one exact new moon, the phase at any moment is just "how far into the cycle" we are.

const SYNODIC_MONTH_DAYS = 29.530588853;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14); // 6 Jan 2000, 18:14 UTC
const DAY_MS = 24 * 60 * 60 * 1000;

// The 8 phases, in order. The keys match the icon file names (assets/weather-icons/moon/).
export const MOON_PHASES = [
  { key: 'new', label: 'New Moon' },
  { key: 'waxing-crescent', label: 'Waxing Crescent' },
  { key: 'first-quarter', label: 'First Quarter' },
  { key: 'waxing-gibbous', label: 'Waxing Gibbous' },
  { key: 'full', label: 'Full Moon' },
  { key: 'waning-gibbous', label: 'Waning Gibbous' },
  { key: 'last-quarter', label: 'Last Quarter' },
  { key: 'waning-crescent', label: 'Waning Crescent' },
] as const;

export type MoonPhaseKey = (typeof MOON_PHASES)[number]['key'];

// Position in the cycle: 0 = new moon, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
export function moonCycle(date: Date): number {
  const days = (date.getTime() - KNOWN_NEW_MOON_MS) / DAY_MS;
  const cycles = days / SYNODIC_MONTH_DAYS;
  return ((cycles % 1) + 1) % 1; // keep it in [0, 1) even for dates before 2000
}

// Which of the 8 phases: each one covers 1/8 of the cycle, centered on its exact moment.
export function moonPhase(date: Date): (typeof MOON_PHASES)[number] {
  const index = Math.round(moonCycle(date) * 8) % 8;
  return MOON_PHASES[index];
}

// How much of the moon's disc is lit, from 0 (new) to 1 (full).
export function moonIllumination(date: Date): number {
  return (1 - Math.cos(2 * Math.PI * moonCycle(date))) / 2;
}

// The next moment the cycle reaches 0.5 (full) or 0 (new).
function nextCyclePoint(date: Date, target: number): Date {
  const cycle = moonCycle(date);
  let remaining = target - cycle;
  if (remaining <= 0) remaining += 1;
  return new Date(date.getTime() + remaining * SYNODIC_MONTH_DAYS * DAY_MS);
}

export function nextFullMoon(date: Date): Date {
  return nextCyclePoint(date, 0.5);
}

export function nextNewMoon(date: Date): Date {
  return nextCyclePoint(date, 0);
}
