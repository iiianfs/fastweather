// Open-Meteo forecast API: https://open-meteo.com/en/docs
// Free for non-commercial use, no API key. Attribution required.

import { saveForecast } from '@/utils/forecast-store';

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';

// Shape of the part of the response we use.
// Open-Meteo returns exactly the fields we ask for in the `current`, `hourly` and `daily` parameters.
export type CurrentWeather = {
  time: string; // ISO date in the location's time zone, e.g. "2026-12-14T17:15"
  temperature_2m: number; // °C
  apparent_temperature: number; // "feels like", °C
  relative_humidity_2m: number; // %
  dew_point_2m: number; // °C
  weather_code: number; // WMO code, see weather-codes.ts
  wind_speed_10m: number; // km/h
  wind_direction_10m: number; // degrees the wind comes FROM: 0 = north, 90 = east
  wind_gusts_10m: number; // km/h
  pressure_msl: number; // hPa, at sea level
  visibility: number; // metres
  uv_index: number;
  precipitation: number; // mm in the last 15 minutes
  is_day: 0 | 1;
};

// Hourly and daily data come as parallel arrays: index i of every array
// belongs to the same hour (or day). time[3] goes with temperature_2m[3], etc.
export type HourlyWeather = {
  time: string[]; // "2026-12-14T18:00"
  temperature_2m: number[];
  weather_code: number[];
  precipitation_probability: number[]; // %
  pressure_msl: number[]; // hPa, used for the pressure trend
  is_day: (0 | 1)[];
};

export type DailyWeather = {
  time: string[]; // "2026-12-14"
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[]; // %
  precipitation_sum: number[]; // mm for the whole day
  uv_index_max: number[];
  sunrise: string[]; // "2026-12-14T07:01", local time of the place
  sunset: string[];
};

export type ForecastResponse = {
  latitude: number;
  longitude: number;
  timezone: string; // "America/Mexico_City"
  utc_offset_seconds: number; // the place's offset from UTC right now, e.g. -21600
  current: CurrentWeather;
  hourly: HourlyWeather;
  daily: DailyWeather;
};

// Several screens can ask for the same city at once (its page on Home, its card in the
// Cities list, the sky behind Search…). This short in-memory cache makes them share one
// request instead of each downloading the same forecast.
const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; promise: Promise<ForecastResponse> }>();

// force = true skips the cache (pull to refresh).
export function getForecast(latitude: number, longitude: number, force = false): Promise<ForecastResponse> {
  const key = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const hit = cache.get(key);
  if (!force && hit && Date.now() - hit.at < CACHE_MS) return hit.promise;

  const promise = fetchForecast(latitude, longitude);
  cache.set(key, { at: Date.now(), promise });
  // Save every fresh download on the phone, once, for offline use and instant startup.
  promise.then((forecast) => saveForecast(latitude, longitude, { forecast, fetchedAt: Date.now() })).catch(() => {});
  // A failed request must not stay cached, or every screen would keep getting the error.
  promise.catch(() => {
    if (cache.get(key)?.promise === promise) cache.delete(key);
  });
  return promise;
}

export async function fetchForecast(latitude: number, longitude: number): Promise<ForecastResponse> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'dew_point_2m',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'pressure_msl',
      'visibility',
      'uv_index',
      'precipitation',
      'is_day',
    ].join(','),
    hourly: 'temperature_2m,weather_code,precipitation_probability,pressure_msl,is_day',
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'precipitation_sum',
      'uv_index_max',
      'sunrise',
      'sunset',
    ].join(','),
    forecast_days: '7',
    timezone: 'auto', // times come back in the location's local time
  });

  const response = await fetch(`${BASE_URL}?${params}`);

  // fetch only throws on network failures; HTTP errors (400, 500…) must be checked by hand.
  if (!response.ok) {
    throw new Error(`Open-Meteo error ${response.status}`);
  }

  return response.json();
}
