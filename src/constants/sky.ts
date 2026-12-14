// Sky colors for the Home screen: the background follows the weather and the time of day,
// like a real sky, instead of plain white/black. Our own palette.
//
// Each gradient goes from the top of the screen to the bottom.

type Condition = 'clear' | 'cloudy' | 'overcast' | 'fog' | 'rain' | 'snow' | 'storm';

// WMO weather code → the kind of sky it looks like.
function conditionFor(code: number): Condition {
  if (code <= 1) return 'clear';
  if (code === 2) return 'cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 71 && code <= 77) return 'snow';
  if (code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'rain'; // drizzle, rain, freezing rain, showers
}

const DAY: Record<Condition, [string, string]> = {
  clear: ['#2F78D0', '#7DB8EC'],
  cloudy: ['#4A77A8', '#8FB0D2'],
  overcast: ['#5B6C80', '#95A4B5'],
  fog: ['#6E7B8B', '#A7B2BE'],
  rain: ['#3D5266', '#6C8195'],
  snow: ['#6683A0', '#A9BED3'],
  storm: ['#2A3341', '#4C5869'],
};

const NIGHT: Record<Condition, [string, string]> = {
  clear: ['#0A1430', '#1E2E58'],
  cloudy: ['#121B32', '#2A3856'],
  overcast: ['#181E27', '#323C4A'],
  fog: ['#1D232C', '#38414E'],
  rain: ['#101824', '#283445'],
  snow: ['#1A2436', '#3C4B63'],
  storm: ['#0C0F16', '#232935'],
};

// Mix a color toward black: amount 0 = unchanged, 1 = black.
function darken(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.round(((n >> shift) & 0xff) * (1 - amount));
  const out = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return `#${out.toString(16).padStart(6, '0')}`;
}

export type SkyPalette = {
  gradient: string; // a CSS linear-gradient for the `backgroundImage` style
  barStyle: 'light'; // status bar icons: always light on these skies
  text: string;
  textSecondary: string;
  card: string;
  cardBorder: string;
  track: string; // empty part of the 7-day temperature bars
};

// In the app's Dark theme, daytime skies are deeper so the screen isn't bright at night indoors.
export function skyPalette(code: number, isDay: boolean, scheme: 'light' | 'dark'): SkyPalette {
  const condition = conditionFor(code);
  let [top, bottom] = isDay ? DAY[condition] : NIGHT[condition];
  if (isDay && scheme === 'dark') {
    top = darken(top, 0.45);
    bottom = darken(bottom, 0.45);
  }

  return {
    gradient: `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)`,
    barStyle: 'light',
    text: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.72)',
    // Translucent cards: the sky shows through, like frosted glass without the blur cost.
    card: 'rgba(0, 0, 0, 0.16)',
    cardBorder: 'rgba(255, 255, 255, 0.14)',
    track: 'rgba(255, 255, 255, 0.18)',
  };
}

// Temperature range bars: cool to warm, drawn across each day's range.
export const TEMPERATURE_GRADIENT = 'linear-gradient(90deg, #7FD1FF 0%, #FFD36E 60%, #FF9F5A 100%)';
