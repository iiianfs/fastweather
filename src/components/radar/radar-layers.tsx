import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import { GeoJSONSource, Layer, Marker, RasterSource } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

import type { PrecipForecast } from '@/api/precip-forecast';
import { RADAR_MAX_ZOOM, RADAR_TILE_SIZE, radarTileUrl, type RadarFrame } from '@/api/radar';

const RADAR_OPACITY = 0.75;

type RadarLayersProps = {
  host: string;
  frames: RadarFrame[];
  current: number; // index of the visible frame
  beforeLayerId: string | undefined; // the basemap's first label layer
};

// The radar frames as MapLibre layers. Used by both the Home card and the full-screen map.
//
// One source + layer per frame, all loaded at once. Only the current one is visible:
// changing a layer's opacity is a GPU property change, so switching frames is instant.
export function RadarLayers({ host, frames, current, beforeLayerId }: RadarLayersProps) {
  return frames.map((f, i) => (
    <RasterSource
      key={f.path}
      id={`radar-${f.time}`}
      tiles={[radarTileUrl(host, f)]}
      tileSize={RADAR_TILE_SIZE}
      // RainViewer has no data above zoom 7. MapLibre then stretches the zoom-7 tiles
      // it already has (no new downloads), so the radar stays visible at any zoom.
      maxzoom={RADAR_MAX_ZOOM}>
      <Layer
        id={`radar-layer-${f.time}`}
        type="raster"
        // Draw the radar under the city names, so they stay readable over the rain.
        beforeId={beforeLayerId}
        paint={{
          'raster-opacity': i === current ? RADAR_OPACITY : 0,
          'raster-fade-duration': 0, // no cross-fade between frames: crisp switching
        }}
      />
    </RasterSource>
  ));
}

type ForecastLayerProps = {
  forecast: PrecipForecast;
  frame: number; // which forecast frame to show (0 = the next 30 minutes)
  beforeLayerId: string | undefined;
};

// Future precipitation from the forecast grid: every grid point is a soft circle coloured
// by its own rain intensity. The circles are wider than the gap between points and fully
// blurred, so neighbours melt into rain areas. Dry points are invisible.
//
// The radar screen mounts this only while a forecast frame is on screen, with a key per frame,
// so each frame is a fresh layer with its final style. (Switching one layer's opacity from a
// fixed 0 to a data-driven expression didn't show anything on Android.)
export function ForecastLayer({ forecast, frame, beforeLayerId }: ForecastLayerProps) {
  // Gap between grid points in screen pixels at zoom 0: MapLibre's world is 512 px wide there,
  // and on the map one degree of latitude grows by 1/cos(latitude) away from the equator.
  // The gap doubles with every zoom level, so the circles keep overlapping as you zoom.
  const gapAtZoom0 = (forecast.spacingDegrees / 360) * 512 / Math.cos((forecast.centerLatitude * Math.PI) / 180);
  // Blurred circles fade to nothing at their edge, so they must reach past their neighbours
  // (1.3 gaps) to merge into continuous rain areas, but not so far that the areas lose their shape.
  const radiusAtZoom0 = gapAtZoom0 * 1.3;
  // Radar reflectivity (dBZ) of this frame at each point. Typed as a map expression:
  // otherwise TypeScript sees a list of strings.
  const value: ExpressionSpecification = ['get', `d${frame}`];

  return (
    <GeoJSONSource id={`precip-forecast-${frame}`} data={forecast.points}>
      <Layer
        id={`precip-forecast-circles-${frame}`}
        type="circle"
        beforeId={beforeLayerId}
        paint={{
          'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 0, radiusAtZoom0, 16, radiusAtZoom0 * 2 ** 16],
          'circle-blur': 1, // soft edges: 1 = fades out across the whole radius
          // Exactly the radar's colours: RainViewer's "Universal Blue" scheme by dBZ, from its
          // published colour table. Light cyan drizzle → deep blue rain → yellow/orange/red storms.
          'circle-color': [
            'interpolate',
            ['linear'],
            value,
            10,
            '#CEC087',
            15,
            '#88DDEE',
            20,
            '#00A3E0',
            25,
            '#0077AA',
            30,
            '#005588',
            34.9,
            '#004768',
            35,
            '#FFEE00',
            40,
            '#FFAA00',
            45,
            '#FF4400',
            50,
            '#C10000',
            55,
            '#FFAAFF',
          ],
          // Invisible below about 0.2 mm/h (12 dBZ): fainter model drizzle spreads a haze over
          // large areas the radar doesn't show. Otherwise as see-through as the radar layer.
          'circle-opacity': ['step', value, 0, 12, 0.75],
        }}
      />
    </GeoJSONSource>
  );
}

// A blue dot with a white ring at the place being shown.
export function PlaceMarker({ latitude, longitude }: { latitude: number; longitude: number }) {
  return (
    <Marker id="place" lngLat={[longitude, latitude]}>
      <View style={styles.marker} />
    </Marker>
  );
}

const styles = StyleSheet.create({
  marker: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: '#3c87f7',
  },
});
