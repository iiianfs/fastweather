import { createContext, useContext, type ReactNode } from 'react';

import { useSelectedPlace } from '@/context/place-context';
import { useForecast, type UseForecast } from '@/hooks/use-forecast';
import { useLocation, type LocationState, type Place } from '@/hooks/use-location';

// The weather for the place being shown, loaded once for the whole app.
// Before, Home loaded it itself; now Search and Settings also need the current
// conditions (to paint the same sky behind them), and Radar needs the same place.
// One provider = one GPS lookup and one forecast request shared by every screen.
type WeatherContextValue = UseForecast & {
  place: Place | null; // the searched city, else the GPS/fallback place; null while unknown
  location: LocationState; // the GPS result, for the "location is off" notice
};

const WeatherContext = createContext<WeatherContextValue | null>(null);

// Must sit inside <PlaceProvider>, because it reads the selected city.
export function WeatherProvider({ children }: { children: ReactNode }) {
  const { selectedPlace, hydrated } = useSelectedPlace();
  const location = useLocation();

  // A city picked in Search wins; otherwise use the GPS (or fallback) place.
  // Wait for the saved city to be read first, so we don't load the wrong place and then jump.
  const gpsPlace = location.status === 'ready' ? location.place : null;
  const place = hydrated ? (selectedPlace ?? gpsPlace) : null;

  const forecast = useForecast(place?.latitude ?? null, place?.longitude ?? null);

  return <WeatherContext value={{ ...forecast, place, location }}>{children}</WeatherContext>;
}

export function useWeather(): WeatherContextValue {
  const value = useContext(WeatherContext);
  if (!value) {
    throw new Error('useWeather must be used inside <WeatherProvider>');
  }
  return value;
}

// The sky to paint right now. Until the forecast arrives, a neutral clear day.
export function useCurrentSky(): { code: number; isDay: boolean } {
  const { state } = useWeather();
  if (state.status !== 'ready') return { code: 0, isDay: true };
  return { code: state.forecast.current.weather_code, isDay: state.forecast.current.is_day === 1 };
}
