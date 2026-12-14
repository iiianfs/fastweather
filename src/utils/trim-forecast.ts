import type { DailyWeather, ForecastResponse } from '@/api/weather';

// A saved forecast can be from yesterday or earlier (opened offline). Its daily list then
// starts on a day that has already passed, and "Today" would show yesterday's weather.
// This drops the past days, so the first day is always the place's real today.
//
// placeToday: the place's date right now, "2026-12-15".
export function trimPastDays(forecast: ForecastResponse, placeToday: string): ForecastResponse {
  const first = forecast.daily.time.findIndex((day) => day >= placeToday);
  // Nothing to drop (fresh data), or every day is past (very old data): leave it as it is.
  if (first <= 0) return forecast;

  // Every daily field is an array with one entry per day: cut them all at the same index.
  const daily = Object.fromEntries(
    Object.entries(forecast.daily).map(([field, values]) => [field, (values as unknown[]).slice(first)]),
  ) as DailyWeather;

  return { ...forecast, daily };
}
