import { useEffect, useState } from 'react';

import { fetchRadarFrames, type RadarData } from '@/api/radar';

export type RadarState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; radar: RadarData };

// RainViewer publishes a new frame about every 10 minutes, so checking more often is wasted requests.
const REFRESH_MS = 10 * 60 * 1000;

export function useRadarFrames(): RadarState {
  const [state, setState] = useState<RadarState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    function load() {
      fetchRadarFrames()
        .then((radar) => {
          if (!cancelled) setState({ status: 'ready', radar });
        })
        .catch((e: unknown) => {
          if (cancelled) return;
          // If a refresh fails, keep showing the frames we already have.
          setState((prev) =>
            prev.status === 'ready' ? prev : { status: 'error', message: e instanceof Error ? e.message : String(e) },
          );
        });
    }

    load();
    const interval = setInterval(load, REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return state;
}
