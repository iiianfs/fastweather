import { useEffect, useState } from 'react';

import { fetchPrecipForecast, RateLimitError, type Box, type PrecipForecast } from '@/api/precip-forecast';

// Kept in memory for 15 minutes per area, so going back to an area you already looked at
// doesn't download it again (each request is 100 of Open-Meteo's free calls).
const CACHE_MS = 15 * 60 * 1000;
// After "429 Too Many Requests", don't ask Open-Meteo for anything for a minute:
// retrying on every map movement would only keep us over the limit.
const BACKOFF_MS = 60 * 1000;

const cache = new Map<string, { at: number; promise: Promise<PrecipForecast> }>();
let blockedUntil = 0;

function boxKey(box: Box): string {
  return [box.west, box.south, box.east, box.north].map((n) => n.toFixed(2)).join(',');
}

function load(box: Box): Promise<PrecipForecast> {
  const key = boxKey(box);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.promise;
  if (Date.now() < blockedUntil) return Promise.reject(new RateLimitError());

  const promise = fetchPrecipForecast(box);
  cache.set(key, { at: Date.now(), promise });
  promise.catch((e: unknown) => {
    cache.delete(key);
    if (e instanceof RateLimitError) blockedUntil = Date.now() + BACKOFF_MS;
  });
  return promise;
}

export type PrecipForecastState = {
  // The latest forecast that loaded. While a new area loads, the previous one stays,
  // so the forecast frames don't disappear from the timeline every time you move the map.
  forecast: PrecipForecast | null;
  loading: boolean;
  error: string | null;
};

// The future-precipitation grid for an area of the map. Pass null while it isn't known yet.
export function usePrecipForecast(box: Box | null): PrecipForecastState {
  const [last, setLast] = useState<PrecipForecast | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const key = box ? boxKey(box) : null;

  useEffect(() => {
    if (!box) return;
    let cancelled = false;
    const requestKey = boxKey(box);
    load(box)
      .then((forecast) => {
        if (!cancelled) setLast(forecast);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const message =
          e instanceof RateLimitError
            ? 'too many requests to Open-Meteo. Try again in a minute.'
            : e instanceof Error
              ? e.message
              : String(e);
        setFailure({ key: requestKey, message });
      });
    return () => {
      cancelled = true;
    };
    // `box` is a new object each time; the key says whether the area really changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loaded = last !== null && key !== null && boxKey(last.box) === key;
  const error = failure && failure.key === key ? failure.message : null;
  return { forecast: last, loading: key !== null && !loaded && !error, error };
}
