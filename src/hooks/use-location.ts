import AsyncStorage from '@react-native-async-storage/async-storage';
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

// The last GPS place, saved on the phone so My Location can show its saved forecast
// right away on the next launch, before the GPS answers (and even without signal).
const LAST_PLACE_KEY = 'last-gps-place';

// Rough distance in km, good enough to tell "same town" from "moved".
function distanceKm(a: Place, b: Place): number {
  const kmPerDegree = 111;
  const dLat = (a.latitude - b.latitude) * kmPerDegree;
  const dLon = (a.longitude - b.longitude) * kmPerDegree * Math.cos((a.latitude * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

export function useLocation(): LocationState {
  const [state, setState] = useState<LocationState>({ status: 'loading' });

  useEffect(() => {
    // If the screen unmounts before we finish, don't call setState on it.
    let cancelled = false;
    let lastPlace: Place | null = null;

    // 0. The place from last time, shown while the GPS works (it only fills a still-loading state).
    AsyncStorage.getItem(LAST_PLACE_KEY)
      .then((raw) => {
        const saved = raw ? (JSON.parse(raw) as Place) : null;
        if (cancelled || !saved || typeof saved.latitude !== 'number' || typeof saved.longitude !== 'number') return;
        lastPlace = saved;
        setState((prev) => (prev.status === 'loading' ? { status: 'ready', place: saved, source: 'gps', canAskAgain: true } : prev));
      })
      .catch(() => {});

    // When the real GPS answers: if we're still within ~2 km of last time, keep the same
    // coordinates, so the forecast already on screen stays instead of reloading for a few metres.
    function settle(place: Place) {
      const keep = lastPlace && distanceKm(lastPlace, place) < 2;
      const finalPlace = keep && lastPlace ? { ...lastPlace, name: place.name ?? lastPlace.name } : place;
      AsyncStorage.setItem(LAST_PLACE_KEY, JSON.stringify(finalPlace)).catch(() => {});
      if (!cancelled) {
        setState({ status: 'ready', place: finalPlace, source: 'gps', canAskAgain: true });
      }
    }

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

      settle({ latitude, longitude, name });
    }

    load().catch(() => {
      // Location services off, timeout, etc. Keep last time's place if we have one;
      // otherwise fall back instead of getting stuck on the spinner.
      if (cancelled) return;
      if (lastPlace) {
        setState({ status: 'ready', place: lastPlace, source: 'gps', canAskAgain: true });
      } else {
        setState({ status: 'ready', place: FALLBACK_PLACE, source: 'fallback', canAskAgain: true });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
