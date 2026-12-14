import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Place } from '@/hooks/use-location';

// The city the user picked in the search screen, or null = "use my location".
// It lives in a Context because several screens need it: Search sets it,
// Home and Radar read it. It's also saved on the phone, so the app reopens on the same city.
type PlaceContextValue = {
  selectedPlace: Place | null;
  setSelectedPlace: (place: Place | null) => void;
  // False until the saved city has been read from storage. Screens wait for it,
  // otherwise they'd load the GPS weather first and then jump to the saved city.
  hydrated: boolean;
};

const STORAGE_KEY = 'selected-place';

const PlaceContext = createContext<PlaceContextValue | null>(null);

function isPlace(value: unknown): value is Place {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.latitude === 'number' && typeof v.longitude === 'number';
}

// Wrap the app in this (in src/app/_layout.tsx) so every screen can reach the value.
export function PlaceProvider({ children }: { children: ReactNode }) {
  const [selectedPlace, setSelectedPlaceState] = useState<Place | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // On startup, read the saved city. Storage only holds text, so it was saved as JSON.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (!saved) return;
        const parsed: unknown = JSON.parse(saved);
        // Never trust stored data blindly: an older app version might have saved another shape.
        if (isPlace(parsed)) setSelectedPlaceState(parsed);
      })
      .catch(() => {
        // Unreadable storage: start with "my location".
      })
      .finally(() => setHydrated(true));
  }, []);

  function setSelectedPlace(place: Place | null) {
    setSelectedPlaceState(place);
    const save = place ? AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(place)) : AsyncStorage.removeItem(STORAGE_KEY);
    save.catch(() => {
      // Not saved: it still applies until the app closes.
    });
  }

  return <PlaceContext value={{ selectedPlace, setSelectedPlace, hydrated }}>{children}</PlaceContext>;
}

// Screens call this instead of useContext(PlaceContext) directly,
// so a missing provider fails loudly instead of returning null.
export function useSelectedPlace(): PlaceContextValue {
  const value = useContext(PlaceContext);
  if (!value) {
    throw new Error('useSelectedPlace must be used inside <PlaceProvider>');
  }
  return value;
}
