import { createContext, useContext, type ReactNode } from 'react';

import { useCities } from '@/context/cities-context';
import { useForecast, type UseForecast } from '@/hooks/use-forecast';
import { useLocation, type LocationState, type Place } from '@/hooks/use-location';

// One page of Home: "My Location" first, then each saved city.
export type CityPage = {
  key: string; // stable id for lists: "my-location" or the city's id
  place: Place | null; // null only for My Location while the GPS hasn't answered
  isMyLocation: boolean;
};

// Shared by every screen:
// - the GPS location, looked up once for the whole app;
// - the list of pages for Home;
// - the place and forecast of the page on screen (activePage), which Radar,
//   Search and Settings use for their map and their sky.
// Each Home page loads its own forecast too; getForecast()'s cache makes the
// active page and this provider share the same request.
type WeatherContextValue = UseForecast & {
  location: LocationState;
  pages: CityPage[];
  place: Place | null; // place of the active page
};

const WeatherContext = createContext<WeatherContextValue | null>(null);

// Must sit inside <CitiesProvider>, because it reads the saved cities.
export function WeatherProvider({ children }: { children: ReactNode }) {
  const { cities, activePage, hydrated } = useCities();
  const location = useLocation();

  const myLocation = location.status === 'ready' ? location.place : null;
  const pages: CityPage[] = [
    { key: 'my-location', place: myLocation, isMyLocation: true },
    ...cities.map((city) => ({ key: city.id, place: city as Place, isMyLocation: false })),
  ];

  // Wait for the saved list before choosing, so we don't load the wrong place and then jump.
  const place = hydrated ? (pages[activePage]?.place ?? null) : null;
  const forecast = useForecast(place?.latitude ?? null, place?.longitude ?? null);

  return <WeatherContext value={{ ...forecast, location, pages, place }}>{children}</WeatherContext>;
}

export function useWeather(): WeatherContextValue {
  const value = useContext(WeatherContext);
  if (!value) {
    throw new Error('useWeather must be used inside <WeatherProvider>');
  }
  return value;
}

// The sky to paint right now (the active page's weather). Until it arrives, a neutral clear day.
export function useCurrentSky(): { code: number; isDay: boolean } {
  const { state } = useWeather();
  if (state.status !== 'ready') return { code: 0, isDay: true };
  return { code: state.forecast.current.weather_code, isDay: state.forecast.current.is_day === 1 };
}
