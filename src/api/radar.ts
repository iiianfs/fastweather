// RainViewer public API: https://www.rainviewer.com/api.html
// Free for personal / educational use. Credit "RainViewer" with a link is required.
// Limits since Jan 1 2026: past frames only (no nowcast), color scheme 2 only,
// max zoom 7, 100 requests per IP per minute.

const MAPS_URL = 'https://api.rainviewer.com/public/weather-maps.json';

// Above this zoom, tiles come back as a "Zoom Level Not Supported" image.
export const RADAR_MAX_ZOOM = 7;

const TILE_SIZE = 512; // 256 or 512: 512 needs 4x fewer tiles for the same area
const COLOR_SCHEME = 2; // Universal Blue, the only one left on the free API
const OPTIONS = '1_1'; // {smooth}_{snow}: smoothed, snow in its own colors

export type RadarFrame = {
  time: number; // Unix seconds (UTC) of the radar image
  path: string; // "/v2/radar/566f68c4e67a"
};

type WeatherMapsResponse = {
  version: string;
  generated: number;
  host: string; // "https://tilecache.rainviewer.com"
  radar: { past: RadarFrame[]; nowcast?: RadarFrame[] };
};

export type RadarData = {
  host: string;
  frames: RadarFrame[]; // oldest first, ~10 minutes apart, about 2 hours in total
};

export async function fetchRadarFrames(): Promise<RadarData> {
  const response = await fetch(MAPS_URL);
  if (!response.ok) {
    throw new Error(`RainViewer error ${response.status}`);
  }
  const data: WeatherMapsResponse = await response.json();
  return { host: data.host, frames: data.radar.past };
}

// The template the map fills in for each tile: {z}/{x}/{y} stay literal,
// react-native-maps replaces them with the tile coordinates it needs.
export function radarTileUrl(host: string, frame: RadarFrame): string {
  return `${host}${frame.path}/${TILE_SIZE}/{z}/{x}/{y}/${COLOR_SCHEME}/${OPTIONS}.png`;
}

export const RADAR_TILE_SIZE = TILE_SIZE;
