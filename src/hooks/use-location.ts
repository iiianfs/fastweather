import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

export type Place = {
  latitude: number;
  longitude: number;
  name: string | null; // "Guadalajara, Jalisco", or null if reverse geocoding failed
};

// Used when the user says no to location access, so the app still shows something.
const FALLBACK_PLACE: Place = { latitude: 19.43, longitude: -99.13, name: 'Mexico City' };

export type LocationState =
  | { status: 'loading' }
  | { status: 'ready'; place: Place; source: 'gps' | 'fallback'; canAskAgain: boolean };

export function useLocation(): LocationState {
  const [state, setState] = useState<LocationState>({ status: 'loading' });

  useEffect(() => {
    // If the screen unmounts before we finish, don't call setState on it.
    let cancelled = false;

    async function load() {
      // 1. Ask for permission (the system dialog only appears the first time).
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        if (!cancelled) {
          setState({ status: 'ready', place: FALLBACK_PLACE, source: 'fallback', canAskAgain: permission.canAskAgain });
        }
        return;
      }

      // 2. Get the position. A cached one from the last 10 minutes is instant;
      //    otherwise ask for a fresh one. Weather doesn't need GPS precision,
      //    and Low accuracy (~1 km) is much faster and uses less battery.
      const position =
        (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 })) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
      const { latitude, longitude } = position.coords;

      // 3. Turn coordinates into a readable name. It's only a label,
      //    so a failure here shouldn't break the screen.
      let name: string | null = null;
      try {
        const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (address) {
          name = [address.city ?? address.subregion, address.region].filter(Boolean).join(', ') || null;
        }
      } catch {
        // ignore: we just show no name
      }

      if (!cancelled) {
        setState({ status: 'ready', place: { latitude, longitude, name }, source: 'gps', canAskAgain: true });
      }
    }

    load().catch(() => {
      // Location services off, timeout, etc. Fall back instead of getting stuck on the spinner.
      if (!cancelled) {
        setState({ status: 'ready', place: FALLBACK_PLACE, source: 'fallback', canAskAgain: true });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
