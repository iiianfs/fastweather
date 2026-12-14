import { useEffect, useState } from 'react';

import { searchCities, type City } from '@/api/geocoding';

export type CitySearchState =
  | { status: 'idle' } // fewer than 2 letters typed
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; cities: City[] };

type Result = { query: string } & ({ status: 'error'; message: string } | { status: 'ready'; cities: City[] });

const MIN_LENGTH = 2;
const DEBOUNCE_MS = 300;

export function useCitySearch(text: string): CitySearchState {
  const [result, setResult] = useState<Result | null>(null);
  const query = text.trim();

  useEffect(() => {
    if (query.length < MIN_LENGTH) return;

    // Debounce: wait until the user stops typing for 300 ms before searching.
    // Typing "Guadalajara" fires one request instead of eleven.
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchCities(query, controller.signal)
        .then((cities) => setResult({ query, status: 'ready', cities }))
        .catch((e: unknown) => {
          // An aborted request isn't an error: the user simply typed more.
          if (controller.signal.aborted) return;
          setResult({ query, status: 'error', message: e instanceof Error ? e.message : String(e) });
        });
    }, DEBOUNCE_MS);

    // Runs when `query` changes again (or the screen closes):
    // cancel the pending timer and abort the request that's in flight.
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Same trick as useForecast: "idle" and "loading" are derived, not stored.
  if (query.length < MIN_LENGTH) return { status: 'idle' };
  if (!result || result.query !== query) return { status: 'loading' };
  return result;
}
