import { createContext, useContext, useState, type ReactNode } from 'react';

import type { Place } from '@/hooks/use-location';

// The city the user picked in the search screen, or null = "use my location".
// It lives in a Context because two screens need it: the search screen sets it,
// the home screen reads it. (Later the radar screen can read it too.)
type PlaceContextValue = {
  selectedPlace: Place | null;
  setSelectedPlace: (place: Place | null) => void;
};

const PlaceContext = createContext<PlaceContextValue | null>(null);

// Wrap the app in this (in src/app/_layout.tsx) so every screen can reach the value.
export function PlaceProvider({ children }: { children: ReactNode }) {
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  return <PlaceContext value={{ selectedPlace, setSelectedPlace }}>{children}</PlaceContext>;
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
