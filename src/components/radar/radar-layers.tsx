import { Layer, Marker, RasterSource } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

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
