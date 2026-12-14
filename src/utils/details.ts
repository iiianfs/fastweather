// Small pure functions that turn raw numbers into the words shown on the detail cards.
// Kept apart from the components so they're easy to read and test.

import type { ForecastResponse } from '@/api/weather';
import { formatHour } from '@/utils/format';

// WHO UV index categories.
export function uvCategory(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Moderate';
  if (uv < 8) return 'High';
  if (uv < 11) return 'Very High';
  return 'Extreme';
}

// The Beaufort scale: wind speed (km/h) in words, the way sailors have described it since 1805.
export function beaufortDescription(kmh: number): string {
  const scale: [number, string][] = [
    [1, 'Calm'],
    [6, 'Light air'],
    [12, 'Light breeze'],
    [20, 'Gentle breeze'],
    [29, 'Moderate breeze'],
    [39, 'Fresh breeze'],
    [50, 'Strong breeze'],
    [62, 'Near gale'],
    [75, 'Gale'],
    [89, 'Strong gale'],
    [103, 'Storm'],
    [118, 'Violent storm'],
  ];
  for (const [below, words] of scale) if (kmh < below) return words;
  return 'Hurricane-force wind';
}

// 0° → "N", 90° → "E", 225° → "SW"…
export function compassPoint(degrees: number): string {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(((degrees % 360) + 360) % 360 / 45) % 8];
}

export function feelsLikeNote(actual: number, feelsLike: number, humidity: number, wind: number): string {
  const diff = feelsLike - actual;
  if (Math.abs(diff) < 2) return 'Similar to the actual temperature.';
  if (diff < 0) return wind >= 15 ? 'Wind is making it feel cooler.' : 'Feels cooler than the actual temperature.';
  return humidity >= 60 ? 'Humidity is making it feel warmer.' : 'Feels warmer than the actual temperature.';
}

export function visibilityNote(km: number): string {
  if (km >= 20) return 'Perfectly clear view.';
  if (km >= 10) return 'Clear view.';
  if (km >= 4) return 'Light haze is affecting visibility.';
  if (km >= 1) return 'Haze or mist is reducing visibility.';
  return 'Fog: very low visibility.';
}

// "50 km", "8.5 km", "600 m"
export function formatDistance(metres: number): string {
  if (metres < 1000) return `${Math.round(metres / 100) * 100} m`;
  const km = metres / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

// "0 mm", "0.4 mm", "12 mm"
export function formatRain(mm: number): string {
  if (mm === 0) return '0 mm';
  return mm < 10 ? `${mm.toFixed(1)} mm` : `${Math.round(mm)} mm`;
}

// Index of the current hour in the hourly arrays ("2026-12-14T17:15" → the "…T17:00" slot).
export function currentHourIndex(forecast: ForecastResponse): number {
  const hour = forecast.current.time.slice(0, 13) + ':00';
  return Math.max(0, forecast.hourly.time.findIndex((t) => t >= hour));
}

// Pressure now vs 3 hours ago: a change of more than 1 hPa counts as a trend.
export function pressureTrend(forecast: ForecastResponse): 'Rising' | 'Falling' | 'Steady' {
  const now = currentHourIndex(forecast);
  if (now < 3) return 'Steady'; // not enough history in today's data
  const change = forecast.hourly.pressure_msl[now] - forecast.hourly.pressure_msl[now - 3];
  if (change > 1) return 'Rising';
  if (change < -1) return 'Falling';
  return 'Steady';
}

// The next sun event, as the iOS card shows it: before sunrise → sunrise;
// during the day → sunset; after sunset → tomorrow's sunrise.
// All times are the place's local time strings, so plain string comparison works.
export function nextSunEvent(forecast: ForecastResponse): {
  title: 'SUNRISE' | 'SUNSET';
  time: string; // "07:01"
  footer: string;
} {
  const now = forecast.current.time;
  const { sunrise, sunset } = forecast.daily;
  if (now < sunrise[0]) {
    return { title: 'SUNRISE', time: formatHour(sunrise[0]), footer: `Sunset: ${formatHour(sunset[0])}` };
  }
  if (now < sunset[0]) {
    return { title: 'SUNSET', time: formatHour(sunset[0]), footer: `Sunrise: ${formatHour(sunrise[0])}` };
  }
  return {
    title: 'SUNRISE',
    time: formatHour(sunrise[1] ?? sunrise[0]),
    footer: `Sunset: ${formatHour(sunset[1] ?? sunset[0])}`,
  };
}
