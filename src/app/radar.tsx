import { Camera, Map, type ViewStateChangeEvent } from '@maplibre/maplibre-react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ForecastLayer, PlaceMarker, RadarLayers } from '@/components/radar/radar-layers';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useWeather } from '@/context/weather-context';
import { useBasemap } from '@/hooks/use-basemap';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { Box } from '@/api/precip-forecast';
import { usePrecipForecast } from '@/hooks/use-precip-forecast';
import { useRadarFrames } from '@/hooks/use-radar-frames';
import { useTheme } from '@/hooks/use-theme';

// Fewer frames = fewer tile requests (RainViewer allows 100 per minute).
// 8 frames ≈ the last 70 minutes.
const FRAME_COUNT = 8;
const FRAME_MS = 600; // time on each frame while playing
const PAUSE_MS = 1500; // linger on "now" and on the last frame

const FUTURE_COLOR = '#B08CFF'; // forecast frames on the timeline, apart from the radar's blue

// The forecast area around a city before the map has moved: about what the map shows at zoom 6.
function boxAround(latitude: number, longitude: number): Box {
  const halfLat = 3;
  const halfLon = halfLat / Math.max(Math.cos((latitude * Math.PI) / 180), 0.3);
  return { west: longitude - halfLon, south: latitude - halfLat, east: longitude + halfLon, north: latitude + halfLat };
}

// The visible area, a bit bigger (so the edges are covered) and snapped outwards to 0.25°,
// so tiny pans reuse the same area (and the cached forecast) instead of downloading again.
function snapBox([west, south, east, north]: [number, number, number, number]): Box {
  const padLat = (north - south) * 0.1;
  const padLon = (east - west) * 0.1;
  const snap = 0.25;
  return {
    west: Math.floor((west - padLon) / snap) * snap,
    south: Math.max(Math.floor((south - padLat) / snap) * snap, -85),
    east: Math.ceil((east + padLon) / snap) * snap,
    north: Math.min(Math.ceil((north + padLat) / snap) * snap, 85),
  };
}

function formatFrameTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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
  // Future frames: Open-Meteo's precipitation forecast for the next 3 hours.
  // Each area costs 100 of Open-Meteo's free calls, so a new area is only requested while you're
  // looking at the forecast: first the area around the city, then the area on screen when you
  // move the map on a forecast frame, or switch to the forecast after moving it.
  const [viewBox, setViewBox] = useState<Box | null>(null); // where the map is now (after you moved it)
  const [requestBox, setRequestBox] = useState<Box | null>(null); // the area to forecast
  const forecastBox = requestBox ?? (place ? boxAround(place.latitude, place.longitude) : null);
  const forecastState = usePrecipForecast(forecastBox);
  const forecast = forecastState.forecast;
  const futureTimes = forecast?.frames ?? [];

  // One timeline: past radar frames first, then forecast frames. `current` indexes both.
  const pastCount = frames.length;
  const total = pastCount + futureTimes.length;
  const nowIndex = pastCount - 1; // the newest radar image

  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(FRAME_COUNT - 1); // start on "now"
  const current = Math.min(index, total - 1); // never past the end if a refresh returns fewer frames
  const isFuture = current > nowIndex;

  // Show frame i. Stepping into the forecast after moving the map asks for the area on screen.
  function goTo(i: number) {
    if (i > nowIndex && viewBox) setRequestBox(viewBox);
    setIndex(i);
  }

  // The map stopped moving after a pan or zoom by you.
  function onMapMoved(event: NativeSyntheticEvent<ViewStateChangeEvent>) {
    if (!event.nativeEvent.userInteraction) return;
    const box = snapBox(event.nativeEvent.bounds);
    setViewBox(box);
    if (isFuture) setRequestBox(box); // only fetch while the forecast is on screen
  }

  // Animation: every tick, move to the next frame (looping back to the first).
  // A timeout per frame (instead of setInterval) lets "now" and the last frame stay longer.
  useEffect(() => {
    if (!playing || total < 2) return;
    const linger = current === nowIndex || current === total - 1;
    const timer = setTimeout(() => goTo((current + 1) % total), linger ? PAUSE_MS : FRAME_MS);
    return () => clearTimeout(timer);
    // goTo only reads viewBox and nowIndex; viewBox is listed so the timer uses the latest area.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, current, total, nowIndex, viewBox]);

  const frameTime = isFuture ? futureTimes[current - pastCount] : frames[current] ? frames[current].time * 1000 : null;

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
        tintColor={theme.textSecondary}
        onRegionDidChange={onMapMoved}>
        <Camera initialViewState={{ center: [place.longitude, place.latitude], zoom: 6 }} minZoom={3} maxZoom={12} />
        {/* Past: real radar (hidden while a forecast frame is on screen: index -1 shows none). */}
        <RadarLayers
          host={radar.radar.host}
          frames={frames}
          current={isFuture ? -1 : current}
          beforeLayerId={basemap.basemap.firstLabelLayerId}
        />
        {/* Future: the forecast grid, mounted only on forecast frames, as a fresh layer per frame. */}
        {forecast && isFuture && (
          <ForecastLayer
            key={current}
            forecast={forecast}
            frame={current - pastCount}
            beforeLayerId={basemap.basemap.firstLabelLayerId}
          />
        )}
        <PlaceMarker latitude={place.latitude} longitude={place.longitude} />
      </Map>

      {closeButton}

      {/* A dry forecast frame would look like a bug (an empty map), so say it. */}
      {isFuture && forecast && (forecast.maxPerFrame[current - pastCount] ?? 0) < 0.2 && (
        <View style={[styles.notice, { top: safeArea.top + Spacing.two, backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small">No precipitation expected nearby</ThemedText>
        </View>
      )}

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

          <View style={styles.time}>
            <ThemedText type="smallBold">{frameTime ? formatFrameTime(frameTime) : '--:--'}</ThemedText>
            <ThemedText type="small" style={{ color: isFuture ? FUTURE_COLOR : theme.textSecondary }}>
              {isFuture ? 'Forecast' : current === nowIndex ? 'Now' : 'Radar'}
            </ThemedText>
          </View>

          {/* One segment per frame (blue = radar, purple = forecast), with a mark at "now".
              Tap a segment to jump there (and pause). */}
          <View style={styles.timeline}>
            {Array.from({ length: total }, (_, i) => {
              const future = i > nowIndex;
              const reached = i <= current;
              return (
                <View key={i} style={styles.segmentSlot}>
                  {i === nowIndex + 1 && <View style={[styles.nowMark, { backgroundColor: theme.text }]} />}
                  <Pressable
                    onPress={() => {
                      setPlaying(false);
                      goTo(i);
                    }}
                    hitSlop={8}
                    style={[
                      styles.segment,
                      { backgroundColor: reached ? (future ? FUTURE_COLOR : '#3c87f7') : theme.backgroundSelected },
                    ]}
                  />
                </View>
              );
            })}
          </View>
        </View>

        {/* Forecast status, so a missing forecast never looks like a silent bug. */}
        {(forecastState.loading || forecastState.error) && (
          <ThemedText type="small" style={[styles.forecastStatus, { color: FUTURE_COLOR }]}>
            {forecastState.error ? `Forecast unavailable: ${forecastState.error}` : 'Loading forecast for this area…'}
          </ThemedText>
        )}

        <View style={styles.attributionRow}>
          <Pressable onPress={() => Linking.openURL('https://www.rainviewer.com/')}>
            <ThemedText type="small" themeColor="textSecondary">
              Radar: RainViewer
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => Linking.openURL('https://open-meteo.com/')}>
            <ThemedText type="small" themeColor="textSecondary">
              Forecast: Open-Meteo
            </ThemedText>
          </Pressable>
        </View>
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
    width: 64,
  },
  timeline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  segmentSlot: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  // A small upright bar between the last radar frame and the first forecast frame.
  nowMark: {
    width: 2,
    height: 14,
    borderRadius: 1,
  },
  notice: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.four,
    marginTop: 4,
  },
  forecastStatus: {
    textAlign: 'center',
  },
  attributionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    columnGap: Spacing.three,
  },
});
