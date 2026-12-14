// Future precipitation for the radar, from Open-Meteo's forecast models.
//
// RainViewer's free API only has past radar now (its forecast frames were discontinued in 2026).
// Open-Meteo forecasts precipitation for any point in 15-minute steps, and accepts many points
// in one request. So we ask for a grid of points covering the area on the map, and draw it ourselves.
// This is a model forecast, not radar: smoother and less precise.

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';

// 10 × 10 = 100 points per request. Open-Meteo counts each point as one call, and the free tier
// allows about 600 calls a minute and 5,000 an hour, so a denser grid quickly hits "429 Too Many Requests".
const GRID = 10;

// Thrown for HTTP 429, so the app can wait before asking again instead of retrying at once.
export class RateLimitError extends Error {
  constructor() {
    super('Too many forecast requests');
  }
}
export const FORECAST_STEP_MINUTES = 30;
const FORECAST_FRAMES = 6; // 6 × 30 min = the next 3 hours

// An area on the map, in degrees.
export type Box = { west: number; south: number; east: number; north: number };

export type PrecipForecast = {
  box: Box;
  frames: number[]; // start time of each frame, UTC milliseconds
  // One point per grid cell; property d0…d5 = radar-style reflectivity (dBZ) for each frame,
  // so the forecast can use exactly the radar's colour scale.
  points: GeoJSON.FeatureCollection<GeoJSON.Point, Record<string, number>>;
  spacingDegrees: number; // distance between neighbouring points (north–south)
  centerLatitude: number; // for converting that distance to pixels on the map
  maxPerFrame: number[]; // heaviest rain anywhere in each frame (mm/h): 0 = a dry frame
};

type PointResponse = {
  latitude: number;
  longitude: number;
  minutely_15: { time: string[]; precipitation: number[] }; // mm in each 15 minutes
};

// Rain rate (mm/h) → radar reflectivity (dBZ), with the classic Marshall–Palmer relation Z = 200·R^1.6.
// This is how weather radars convert their echoes into rain rates, used here the other way round.
export function rainToDbz(mmPerHour: number): number {
  if (mmPerHour <= 0) return -32; // nothing: below every colour in the scale
  return 10 * Math.log10(200 * mmPerHour ** 1.6);
}

export async function fetchPrecipForecast(box: Box): Promise<PrecipForecast> {
  const stepLat = (box.north - box.south) / (GRID - 1);
  const stepLon = (box.east - box.west) / (GRID - 1);

  const lats: string[] = [];
  const lons: string[] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      lats.push((box.south + i * stepLat).toFixed(3));
      const lon = box.west + j * stepLon;
      lons.push((((lon + 540) % 360) - 180).toFixed(3)); // keep longitudes within -180…180
    }
  }

  const params = new URLSearchParams({
    latitude: lats.join(','),
    longitude: lons.join(','),
    minutely_15: 'precipitation',
    forecast_minutely_15: String((FORECAST_FRAMES * FORECAST_STEP_MINUTES) / 15),
    timezone: 'GMT', // times in UTC, so they compare directly with the radar's timestamps
  });
  const response = await fetch(`${BASE_URL}?${params}`);
  if (response.status === 429) {
    throw new RateLimitError();
  }
  if (!response.ok) {
    throw new Error(`Open-Meteo forecast error ${response.status}`);
  }
  const data: PointResponse[] = await response.json();

  const times = data[0]?.minutely_15.time ?? [];
  const perFrame = FORECAST_STEP_MINUTES / 15; // 15-minute values in each frame
  const frames = Array.from({ length: FORECAST_FRAMES }, (_, k) => Date.parse(`${times[k * perFrame]}:00Z`));
  const maxPerFrame = frames.map(() => 0);

  const features = data.map((point) => {
    const properties: Record<string, number> = {};
    for (let k = 0; k < FORECAST_FRAMES; k++) {
      // Sum the 15-minute amounts in this frame, then scale to mm per hour.
      let mm = 0;
      for (let q = 0; q < perFrame; q++) mm += point.minutely_15.precipitation[k * perFrame + q] ?? 0;
      const rate = mm * (60 / FORECAST_STEP_MINUTES);
      maxPerFrame[k] = Math.max(maxPerFrame[k], rate);
      properties[`d${k}`] = rainToDbz(rate);
    }
    return {
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [point.longitude, point.latitude] },
      properties,
    };
  });

  return {
    box,
    frames,
    points: { type: 'FeatureCollection', features },
    spacingDegrees: stepLat,
    centerLatitude: (box.south + box.north) / 2,
    maxPerFrame,
  };
}
