import { Camera, Layer, Map, Marker, RasterSource } from '@maplibre/maplibre-react-native';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RADAR_MAX_ZOOM, RADAR_TILE_SIZE, radarTileUrl } from '@/api/radar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useSelectedPlace } from '@/context/place-context';
import { useBasemap } from '@/hooks/use-basemap';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLocation } from '@/hooks/use-location';
import { useRadarFrames } from '@/hooks/use-radar-frames';
import { useTheme } from '@/hooks/use-theme';

// Fewer frames = fewer tile requests (RainViewer allows 100 per minute).
// 8 frames ≈ the last 70 minutes.
const FRAME_COUNT = 8;
const FRAME_MS = 600; // time on each frame while playing
const LAST_FRAME_MS = 1500; // linger on the newest frame before looping
const RADAR_OPACITY = 0.75;

function formatFrameTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function RadarScreen() {
  const theme = useTheme();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const safeArea = useSafeAreaInsets();

  // Same place as Home: the searched city, or the GPS/fallback location.
  const { selectedPlace, hydrated } = useSelectedPlace();
  const location = useLocation();
  const gpsPlace = location.status === 'ready' ? location.place : null;
  const place = hydrated ? (selectedPlace ?? gpsPlace) : null;

  const basemap = useBasemap(scheme);
  const radar = useRadarFrames();
  const frames = radar.status === 'ready' ? radar.radar.frames.slice(-FRAME_COUNT) : [];

  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(FRAME_COUNT - 1); // start on the newest frame
  // If a refresh returns fewer frames, don't point past the end.
  const current = Math.min(index, frames.length - 1);

  // Animation: every tick, move to the next frame (looping back to the first).
  // A timeout per frame (instead of setInterval) lets the last frame stay longer.
  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const isLast = current === frames.length - 1;
    const timer = setTimeout(() => setIndex((current + 1) % frames.length), isLast ? LAST_FRAME_MS : FRAME_MS);
    return () => clearTimeout(timer);
  }, [playing, current, frames.length]);

  const error = basemap.status === 'error' ? basemap.message : radar.status === 'error' ? radar.message : null;
  if (error) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Could not load the radar</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {error}
        </ThemedText>
      </ThemedView>
    );
  }

  if (!place || basemap.status !== 'ready' || radar.status !== 'ready') {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  const { host } = radar.radar;
  const { style, firstLabelLayerId } = basemap.basemap;
  const frame = frames[current];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Map
        // A new key re-creates the map when the place changes, so it opens centered on it.
        key={`${place.latitude},${place.longitude}`}
        style={StyleSheet.absoluteFill}
        mapStyle={style}
        logo={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        // MapLibre's (i) button shows the OpenStreetMap / CARTO credits from the style.
        attribution
        attributionPosition={{ top: safeArea.top + Spacing.two, right: Spacing.two }}
        tintColor={theme.textSecondary}>
        <Camera
          initialViewState={{ center: [place.longitude, place.latitude], zoom: 6 }}
          minZoom={3}
          maxZoom={12}
        />

        {/* One source + layer per frame, all loaded at once. Only the current one is visible:
            changing a layer's opacity is a GPU property change, so switching frames is instant. */}
        {frames.map((f, i) => (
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
              beforeId={firstLabelLayerId}
              paint={{
                'raster-opacity': i === current ? RADAR_OPACITY : 0,
                'raster-fade-duration': 0, // no cross-fade between frames: crisp switching
              }}
            />
          </RasterSource>
        ))}

        <Marker id="place" lngLat={[place.longitude, place.latitude]}>
          <View style={[styles.marker, { borderColor: theme.background }]} />
        </Marker>
      </Map>

      {/* Controls float over the map, above the tab bar. */}
      <ThemedView
        type="backgroundElement"
        style={[styles.controls, { bottom: safeArea.bottom + BottomTabInset + Spacing.three }]}>
        <View style={styles.controlsRow}>
          <Pressable
            onPress={() => setPlaying((p) => !p)}
            accessibilityLabel={playing ? 'Pause' : 'Play'}
            style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}>
            <SymbolView
              name={
                playing
                  ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
                  : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
              }
              tintColor={theme.text}
              size={22}
            />
          </Pressable>

          <ThemedText type="smallBold" style={styles.time}>
            {frame ? formatFrameTime(frame.time) : '--:--'}
          </ThemedText>

          {/* One segment per frame; tap to jump there (and pause). */}
          <View style={styles.timeline}>
            {frames.map((f, i) => (
              <Pressable
                key={f.path}
                onPress={() => {
                  setPlaying(false);
                  setIndex(i);
                }}
                hitSlop={8}
                style={[styles.segment, { backgroundColor: i <= current ? '#3c87f7' : theme.backgroundSelected }]}
              />
            ))}
          </View>
        </View>

        <Pressable onPress={() => Linking.openURL('https://www.rainviewer.com/')}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.attribution}>
            Radar data by RainViewer.com
          </ThemedText>
        </Pressable>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  marker: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    backgroundColor: '#3c87f7',
  },
  controls: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.one,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  playButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  time: {
    width: 52,
  },
  timeline: {
    flex: 1,
    flexDirection: 'row',
    gap: 3,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  attribution: {
    textAlign: 'center',
  },
});
