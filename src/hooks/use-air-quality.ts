import { useEffect, useState } from 'react';

import { fetchAirQuality, type AirQuality } from '@/api/air-quality';

// Air quality for a place, or null while loading / if it failed.
// It's an extra tile: if it fails, the tile simply doesn't show, the rest of the page is fine.
export function useAirQuality(latitude: number, longitude: number): AirQuality | null {
  const [result, setResult] = useState<{ key: string; air: AirQuality } | null>(null);
  const key = `${latitude},${longitude}`;

  useEffect(() => {
    let cancelled = false;
    const requestKey = `${latitude},${longitude}`;
    fetchAirQuality(latitude, longitude)
      .then((air) => {
        if (!cancelled) setResult({ key: requestKey, air });
      })
      .catch(() => {
        // Leave the tile hidden.
      });
    return () => {
      cancelled = true;
    };
  }, [latitude, longitude]);

  // A result for other coordinates is stale: hide it until this place's arrives.
  return result && result.key === key ? result.air : null;
}
