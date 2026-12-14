// Open-Meteo geocoding API: https://open-meteo.com/en/docs/geocoding-api
// Turns a city name into coordinates. Same terms as the forecast API (free, no key).

const BASE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

export type City = {
  id: number;
  name: string; // "Guadalajara"
  latitude: number;
  longitude: number;
  country?: string; // "Mexico"
  country_code?: string; // "MX"
  admin1?: string; // state / province: "Jalisco"
  population?: number;
};

// When nothing matches, Open-Meteo leaves out `results` entirely (it doesn't send []).
type SearchResponse = { results?: City[] };

// `signal` lets the caller cancel the request (when the user keeps typing).
export async function searchCities(query: string, signal?: AbortSignal): Promise<City[]> {
  const params = new URLSearchParams({
    name: query,
    count: '10',
    language: 'en',
    format: 'json',
  });

  const response = await fetch(`${BASE_URL}?${params}`, { signal });
  if (!response.ok) {
    throw new Error(`Open-Meteo geocoding error ${response.status}`);
  }

  const data: SearchResponse = await response.json();
  return data.results ?? [];
}

// "Guadalajara, Jalisco, Mexico" — skips the parts that are missing.
export function describeCity(city: City): string {
  return [city.name, city.admin1, city.country].filter(Boolean).join(', ');
}
