import type { StyleSpecification } from '@maplibre/maplibre-react-native';

// Base map: CARTO basemaps, drawn from OpenStreetMap data, as *vector* tiles.
// https://github.com/CartoDB/basemap-styles
//
// Vector = the map arrives as data (roads, water, names) and MapLibre draws it on the GPU,
// so zooming is smooth and sharp at every level, unlike images that have to load per zoom.
//
// Free for non-commercial use up to 5 million tiles a month, with a free API key.
// Attribution "© OpenStreetMap contributors © CARTO" is shown by MapLibre's (i) button,
// which reads it from the style.
//
// The key comes from .env.local (not committed to git):
//   EXPO_PUBLIC_CARTO_API_KEY=your_key_here
// Expo copies EXPO_PUBLIC_* variables into the app when it bundles it.
// Anything shipped inside an app can be extracted, so this is a "public" key, not a secret.

export const CARTO_API_KEY = process.env.EXPO_PUBLIC_CARTO_API_KEY ?? '';

const STYLE_URLS = {
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
} as const;

export type Basemap = {
  style: StyleSpecification;
  // The radar is inserted just below this layer, so city names stay on top of the rain.
  firstLabelLayerId: string | undefined;
};

function withKey(url: string): string {
  if (!CARTO_API_KEY) return url;
  return `${url}${url.includes('?') ? '&' : '?'}key=${encodeURIComponent(CARTO_API_KEY)}`;
}

// Downloaded once per theme and kept in memory: switching tabs or themes back is instant.
const cache = new Map<'light' | 'dark', Promise<Basemap>>();

async function load(scheme: 'light' | 'dark'): Promise<Basemap> {
  const response = await fetch(withKey(STYLE_URLS[scheme]));
  if (!response.ok) {
    throw new Error(`CARTO style error ${response.status}`);
  }
  const style: StyleSpecification = await response.json();

  // Add our key to every tile address in the style's sources.
  for (const source of Object.values(style.sources)) {
    if ('tiles' in source && source.tiles) {
      source.tiles = source.tiles.map(withKey);
    }
  }

  const firstLabelLayerId = style.layers.find((layer) => layer.type === 'symbol')?.id;
  return { style, firstLabelLayerId };
}

export function loadBasemap(scheme: 'light' | 'dark'): Promise<Basemap> {
  let promise = cache.get(scheme);
  if (!promise) {
    promise = load(scheme);
    // If it failed, forget it so the next attempt tries again.
    promise.catch(() => cache.delete(scheme));
    cache.set(scheme, promise);
  }
  return promise;
}
