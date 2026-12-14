import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { Place } from '@/hooks/use-location';
import { deleteStoredForecast } from '@/utils/forecast-store';

// Saved cities, like the iOS Weather list.
// Home shows one page per city: page 0 is always "My Location" (GPS),
// pages 1…n are the saved cities in order.

export type SavedCity = Place & { id: string };

type CitiesContextValue = {
  cities: SavedCity[];
  activePage: number; // 0 = My Location, i = cities[i - 1]
  setActivePage: (page: number) => void;
  addCity: (city: SavedCity) => number; // returns the page the city is on
  removeCity: (id: string) => void;
  moveCity: (from: number, to: number) => void; // indexes in `cities`
  // False until the saved list has been read from storage. Screens wait for it,
  // otherwise they'd show "My Location" first and then jump to the saved page.
  hydrated: boolean;
};

const CITIES_KEY = 'saved-cities';
const PAGE_KEY = 'active-page';
const OLD_SELECTED_PLACE_KEY = 'selected-place'; // from the version with a single searched city

const CitiesContext = createContext<CitiesContextValue | null>(null);

function isSavedCity(value: unknown): value is SavedCity {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.latitude === 'number' && typeof v.longitude === 'number';
}

export function cityId(latitude: number, longitude: number): string {
  return `${latitude.toFixed(3)},${longitude.toFixed(3)}`;
}

function save(cities: SavedCity[], page: number) {
  AsyncStorage.multiSet([
    [CITIES_KEY, JSON.stringify(cities)],
    [PAGE_KEY, String(page)],
  ]).catch(() => {
    // Not saved: it still applies until the app closes.
  });
}

export function CitiesProvider({ children }: { children: ReactNode }) {
  const [cities, setCities] = useState<SavedCity[]>([]);
  const [activePage, setActivePageState] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  // On startup, read the saved list. Storage only holds text, so it was saved as JSON.
  useEffect(() => {
    async function load() {
      const [[, rawCities], [, rawPage], [, rawOld]] = await AsyncStorage.multiGet([
        CITIES_KEY,
        PAGE_KEY,
        OLD_SELECTED_PLACE_KEY,
      ]);

      // Never trust stored data blindly: keep only entries with the right shape.
      let loaded: SavedCity[] = rawCities ? (JSON.parse(rawCities) as unknown[]).filter(isSavedCity) : [];
      let page = Number(rawPage ?? 0) || 0;

      // One-time move from the old single "selected city" to the new list.
      if (rawOld) {
        const old = JSON.parse(rawOld) as Partial<Place>;
        if (typeof old.latitude === 'number' && typeof old.longitude === 'number') {
          const id = cityId(old.latitude, old.longitude);
          if (!loaded.some((c) => c.id === id)) {
            loaded = [...loaded, { id, latitude: old.latitude, longitude: old.longitude, name: old.name ?? null }];
            page = loaded.length;
          }
        }
        await AsyncStorage.removeItem(OLD_SELECTED_PLACE_KEY);
        save(loaded, page);
      }

      setCities(loaded);
      setActivePageState(Math.min(page, loaded.length)); // never past the last page
    }

    load()
      .catch(() => {
        // Unreadable storage: start with just "My Location".
      })
      .finally(() => setHydrated(true));
  }, []);

  function setActivePage(page: number) {
    setActivePageState(page);
    save(cities, page);
  }

  function addCity(city: SavedCity): number {
    const existing = cities.findIndex((c) => c.id === city.id);
    if (existing >= 0) {
      setActivePage(existing + 1);
      return existing + 1;
    }
    const next = [...cities, city];
    setCities(next);
    setActivePageState(next.length);
    save(next, next.length);
    return next.length;
  }

  function removeCity(id: string) {
    const index = cities.findIndex((c) => c.id === id);
    if (index < 0) return;
    // Its saved forecast isn't needed any more.
    deleteStoredForecast(cities[index].latitude, cities[index].longitude);
    const next = cities.filter((c) => c.id !== id);
    // Keep looking at the same city if possible; if it was the one removed, show the page before it.
    const removedPage = index + 1;
    const page = activePage > removedPage ? activePage - 1 : activePage === removedPage ? removedPage - 1 : activePage;
    setCities(next);
    setActivePageState(page);
    save(next, page);
  }

  // Reorder: take the city out of `from` and put it back at `to`.
  // The page on screen keeps showing the same city, wherever it moved.
  function moveCity(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= cities.length || to >= cities.length) return;
    const activeId = activePage > 0 ? cities[activePage - 1]?.id : null;
    const next = [...cities];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const page = activeId ? next.findIndex((c) => c.id === activeId) + 1 : activePage;
    setCities(next);
    setActivePageState(page);
    save(next, page);
  }

  return (
    <CitiesContext value={{ cities, activePage, setActivePage, addCity, removeCity, moveCity, hydrated }}>
      {children}
    </CitiesContext>
  );
}

// Screens call this instead of useContext(CitiesContext) directly,
// so a missing provider fails loudly instead of returning null.
export function useCities(): CitiesContextValue {
  const value = useContext(CitiesContext);
  if (!value) {
    throw new Error('useCities must be used inside <CitiesProvider>');
  }
  return value;
}
