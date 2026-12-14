import { Camera, Map } from '@maplibre/maplibre-react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceMarker, RadarLayers } from '@/components/radar/radar-layers';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useWeather } from '@/context/weather-context';
import { useBasemap } from '@/hooks/use-basemap';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRadarFrames } from '@/hooks/use-radar-frames';
import { useTheme } from '@/hooks/use-theme';

// Fewer frames = fewer tile requests (RainViewer allows 100 per minute).
// 8 frames ≈ the last 70 minutes.
const FRAME_COUNT = 8;
const FRAME_MS = 600; // time on each frame while playing
const LAST_FRAME_MS = 1500; // linger on the newest frame before looping

function formatFrameTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Full-screen animated radar, opened from the precipitation card on Home.
export default function RadarScreen() {
  const router = useRouter();
  const theme = useTheme();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const safeArea = useSafeAreaInsets();

  // Same place as Home: the searched city, or the GPS/fallback location.
  const { place } = useWeather();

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

  // Round ✕ in the top-left corner, over the map.
  const closeButton = (
    <Pressable
      onPress={() => router.back()}
      accessibilityLabel="Close radar"
      hitSlop={8}
      style={({ pressed }) => [
        styles.closeButton,
        { top: safeArea.top + Spacing.two, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}>
      <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={theme.text} size={18} />
    </Pressable>
  );

  const error = basemap.status === 'error' ? basemap.message : radar.status === 'error' ? radar.message : null;
  if (error || !place || basemap.status !== 'ready' || radar.status !== 'ready') {
    return (
      <ThemedView style={styles.centered}>
        {error ? (
          <>
            <ThemedText>Could not load the radar</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {error}
            </ThemedText>
          </>
        ) : (
          <ActivityIndicator size="large" />
        )}
        {closeButton}
      </ThemedView>
    );
  }

  const frame = frames[current];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Status bar icons that contrast with the map (light map → dark icons). */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <Map
        // A new key re-creates the map when the place changes, so it opens centered on it.
        key={`${place.latitude},${place.longitude}`}
        style={StyleSheet.absoluteFill}
        mapStyle={basemap.basemap.style}
        logo={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        // MapLibre's (i) button shows the OpenStreetMap / CARTO credits from the style.
        attribution
        attributionPosition={{ top: safeArea.top + Spacing.two, right: Spacing.two }}
        tintColor={theme.textSecondary}>
        <Camera initialViewState={{ center: [place.longitude, place.latitude], zoom: 6 }} minZoom={3} maxZoom={12} />
        <RadarLayers
          host={radar.radar.host}
          frames={frames}
          current={current}
          beforeLayerId={basemap.basemap.firstLabelLayerId}
        />
        <PlaceMarker latitude={place.latitude} longitude={place.longitude} />
      </Map>

      {closeButton}

      {/* Controls float over the map, above the system navigation bar. */}
      <ThemedView type="backgroundElement" style={[styles.controls, { bottom: safeArea.bottom + Spacing.three }]}>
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
  closeButton: {
    position: 'absolute',
    left: Spacing.three,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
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
