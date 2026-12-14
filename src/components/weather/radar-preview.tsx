import { Camera, Map } from '@maplibre/maplibre-react-native';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { PlaceMarker, RadarLayers } from '@/components/radar/radar-layers';
import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { Spacing } from '@/constants/theme';
import { useBasemap } from '@/hooks/use-basemap';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useRadarFrames } from '@/hooks/use-radar-frames';
import type { Place } from '@/hooks/use-location';

const MAP_HEIGHT = 220;

// The "PRECIPITATION" card on Home: a small, still map with the latest radar frame.
// Tapping anywhere on it opens the full-screen animated radar.
export function RadarPreview({ place }: { place: Place }) {
  const router = useRouter();
  const sky = useSky();
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const basemap = useBasemap(scheme);
  const radar = useRadarFrames();

  const ready = basemap.status === 'ready' && radar.status === 'ready';
  // Only the newest frame: a preview doesn't need the other 7 frames' tiles.
  const latest = radar.status === 'ready' ? radar.radar.frames.slice(-1) : [];

  return (
    <Pressable
      onPress={() => router.push('/radar')}
      accessibilityRole="button"
      accessibilityLabel="Open precipitation map"
      style={({ pressed }) => pressed && styles.pressed}>
      <SkyCard>
        <View style={styles.heading}>
          <SymbolView name={{ ios: 'umbrella.fill', android: 'umbrella', web: 'umbrella' }} tintColor={sky.textSecondary} size={14} />
          <SkyText type="caption" secondary style={styles.headingText}>
            PRECIPITATION
          </SkyText>
          <SymbolView
            name={{ ios: 'arrow.up.left.and.arrow.down.right', android: 'open_in_full', web: 'open_in_full' }}
            tintColor={sky.textSecondary}
            size={14}
          />
        </View>

        {/* pointerEvents="none": the little map doesn't pan or zoom; the whole card is one button. */}
        <View style={styles.mapBox} pointerEvents="none">
          {ready ? (
            <Map
              key={`${place.latitude},${place.longitude}`}
              style={StyleSheet.absoluteFill}
              mapStyle={basemap.basemap.style}
              logo={false}
              compass={false}
              attribution={false} // credits are shown on the full-screen map
              scaleBar={false}>
              <Camera initialViewState={{ center: [place.longitude, place.latitude], zoom: 5.5 }} />
              <RadarLayers
                host={radar.radar.host}
                frames={latest}
                current={0}
                beforeLayerId={basemap.basemap.firstLabelLayerId}
              />
              <PlaceMarker latitude={place.latitude} longitude={place.longitude} />
            </Map>
          ) : (
            <ActivityIndicator color={sky.text} style={styles.loading} />
          )}
        </View>
      </SkyCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  headingText: {
    flex: 1,
  },
  mapBox: {
    height: MAP_HEIGHT,
  },
  loading: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
});
