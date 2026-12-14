import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getForecast, type ForecastResponse } from '@/api/weather';

export type ForecastState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; forecast: ForecastResponse; fetchedAt: number };

export type UseForecast = {
  state: ForecastState;
  refresh: () => void; // fetch again, keeping the current data on screen meanwhile
  refreshing: boolean; // true during a refresh (not during the first load)
};

// Open-Meteo updates its models roughly every 15 minutes, so refetching sooner rarely changes anything.
const STALE_AFTER_MS = 15 * 60 * 1000;

// What the last finished request returned, and for which coordinates.
type Result = { key: string } & (
  | { status: 'error'; message: string }
  | { status: 'ready'; forecast: ForecastResponse; fetchedAt: number }
);

// Pass null while the location isn't known yet: the hook waits.
export function useForecast(latitude: number | null, longitude: number | null): UseForecast {
  const [result, setResult] = useState<Result | null>(null);
  const [reloadCount, setReloadCount] = useState(0); // bumping it re-runs the effect below
  const [refreshing, setRefreshing] = useState(false);
  const key = latitude === null || longitude === null ? null : `${latitude},${longitude}`;

  // When the last successful fetch happened. A ref, not state: changing it shouldn't re-render.
  const fetchedAtRef = useRef(0);
  // Set by refresh(): the next fetch must skip the shared cache and download fresh data.
  const forceNextRef = useRef(false);

  useEffect(() => {
    if (latitude === null || longitude === null) return;

    let cancelled = false;
    const requestKey = `${latitude},${longitude}`;
    const force = forceNextRef.current;
    forceNextRef.current = false;

    getForecast(latitude, longitude, force)
      .then((forecast) => {
        if (cancelled) return;
        const fetchedAt = Date.now();
        fetchedAtRef.current = fetchedAt;
        setResult({ key: requestKey, status: 'ready', forecast, fetchedAt });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : String(e);
        // If a refresh fails (e.g. no signal), keep showing the data we already have.
        setResult((prev) =>
          prev && prev.key === requestKey && prev.status === 'ready'
            ? prev
            : { key: requestKey, status: 'error', message },
        );
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });

    return () => {
      cancelled = true;
    };
    // Runs again when the coordinates change or when refresh() bumps reloadCount.
  }, [latitude, longitude, reloadCount]);

  function refresh() {
    forceNextRef.current = true;
    setRefreshing(true);
    setReloadCount((n) => n + 1);
  }

  // Coming back to the app after a while: refresh quietly if the data is old.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      const isStale = Date.now() - fetchedAtRef.current > STALE_AFTER_MS;
      if (appState === 'active' && fetchedAtRef.current > 0 && isStale) {
        setReloadCount((n) => n + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  // "Loading" is derived: no result yet, or the last one is for other coordinates.
  // A refresh keeps the same coordinates, so the old data stays visible while it runs.
  const state: ForecastState = !result || result.key !== key ? { status: 'loading' } : result;
  return { state, refresh, refreshing };
}
