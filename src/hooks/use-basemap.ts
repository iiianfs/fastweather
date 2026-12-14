import { useEffect, useState } from 'react';

import { loadBasemap, type Basemap } from '@/api/basemap';

export type BasemapState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; basemap: Basemap };

type Result = { scheme: 'light' | 'dark' } & (
  | { status: 'error'; message: string }
  | { status: 'ready'; basemap: Basemap }
);

export function useBasemap(scheme: 'light' | 'dark'): BasemapState {
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadBasemap(scheme)
      .then((basemap) => {
        if (!cancelled) setResult({ scheme, status: 'ready', basemap });
      })
      .catch((e: unknown) => {
        if (!cancelled) setResult({ scheme, status: 'error', message: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [scheme]);

  // Same pattern as useForecast: a result for the other theme means we're still loading this one.
  if (!result || result.scheme !== scheme) return { status: 'loading' };
  return result;
}
