import { useEffect, useState } from 'react';

import { fetchForecast, type ForecastResponse } from '@/api/weather';

export type ForecastState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; forecast: ForecastResponse };

// What the last finished request returned, and for which coordinates.
type Result = { key: string } & ({ status: 'error'; message: string } | { status: 'ready'; forecast: ForecastResponse });

// Pass null while the location isn't known yet: the hook waits.
export function useForecast(latitude: number | null, longitude: number | null): ForecastState {
  const [result, setResult] = useState<Result | null>(null);
  const key = latitude === null || longitude === null ? null : `${latitude},${longitude}`;

  useEffect(() => {
    if (latitude === null || longitude === null) return;

    let cancelled = false;
    const requestKey = `${latitude},${longitude}`;

    fetchForecast(latitude, longitude)
      .then((forecast) => {
        if (!cancelled) setResult({ key: requestKey, status: 'ready', forecast });
      })
      .catch((e: unknown) => {
        if (!cancelled) setResult({ key: requestKey, status: 'error', message: e instanceof Error ? e.message : String(e) });
      });

    return () => {
      cancelled = true;
    };
    // Runs again whenever the coordinates change (later: when the user picks another city).
  }, [latitude, longitude]);

  // "Loading" isn't stored: it's derived. If the last result is for other
  // coordinates (or there's none yet), the request for these ones is still running.
  if (!result || result.key !== key) return { status: 'loading' };
  return result;
}
