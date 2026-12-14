import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ForecastResponse } from '@/api/weather';

// The last forecast downloaded for each place, saved on the phone.
// Opening the app shows it instantly (and without signal), while a fresh one downloads.

const PREFIX = 'forecast:';

export type StoredForecast = {
  forecast: ForecastResponse;
  fetchedAt: number; // when it was downloaded (milliseconds since 1970)
};

// One entry per place; nearby coordinates (≈100 m) share an entry.
export function forecastKey(latitude: number, longitude: number): string {
  return `${PREFIX}${latitude.toFixed(3)},${longitude.toFixed(3)}`;
}

export async function loadStoredForecast(latitude: number, longitude: number): Promise<StoredForecast | null> {
  try {
    const raw = await AsyncStorage.getItem(forecastKey(latitude, longitude));
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<StoredForecast>;
    // Never trust stored data blindly: an older app version may have saved another shape.
    if (typeof stored.fetchedAt !== 'number' || !stored.forecast?.current || !stored.forecast.daily) return null;
    return stored as StoredForecast;
  } catch {
    return null;
  }
}

export function saveForecast(latitude: number, longitude: number, value: StoredForecast): void {
  AsyncStorage.setItem(forecastKey(latitude, longitude), JSON.stringify(value)).catch(() => {
    // Not saved: the app still works, it just won't have this one offline.
  });
}

export function deleteStoredForecast(latitude: number, longitude: number): void {
  AsyncStorage.removeItem(forecastKey(latitude, longitude)).catch(() => {});
}
