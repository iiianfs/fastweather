import { ActivityIndicator, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CurrentConditions, todayRange } from '@/components/weather/current-conditions';
import { DailyForecast } from '@/components/weather/daily-forecast';
import { HourlyForecast } from '@/components/weather/hourly-forecast';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useSelectedPlace } from '@/context/place-context';
import { useForecast } from '@/hooks/use-forecast';
import { useLocation } from '@/hooks/use-location';
import { useTheme } from '@/hooks/use-theme';
import { formatClock } from '@/utils/format';

export default function HomeScreen() {
  const router = useRouter();
  const { selectedPlace, setSelectedPlace, hydrated } = useSelectedPlace();
  const location = useLocation();

  // A city picked in Search wins; otherwise use the GPS (or fallback) place.
  // Wait for the saved city to be read first, so we don't load the wrong place and then jump.
  const gpsPlace = location.status === 'ready' ? location.place : null;
  const place = hydrated ? (selectedPlace ?? gpsPlace) : null;
  const { state: weather, refresh, refreshing } = useForecast(place?.latitude ?? null, place?.longitude ?? null);

  // Keep content clear of the notch/status bar and the tab bar (same approach as the template's explore.tsx).
  const theme = useTheme();
  const safeArea = useSafeAreaInsets();
  const insets = { ...safeArea, bottom: safeArea.bottom + BottomTabInset + Spacing.three };
  const platformPadding = Platform.select({
    android: { paddingTop: insets.top, paddingBottom: insets.bottom },
    web: { paddingTop: Spacing.six, paddingBottom: Spacing.four },
  });

  if (weather.status === 'error') {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Could not load the weather</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {weather.message}
        </ThemedText>
      </ThemedView>
    );
  }

  // Still waiting for a place or for the forecast.
  if (!place || weather.status === 'loading') {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  const { current, hourly, daily } = weather.forecast;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInset={insets} // iOS
      contentContainerStyle={[styles.content, platformPadding]}
      // Pull down from the top to fetch the forecast again.
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          progressViewOffset={insets.top} // Android: show the spinner below the status bar
          tintColor={theme.textSecondary}
        />
      }>
      <ThemedView style={styles.toolbar}>
        {/* Only offered when a searched city is showing: tapping it goes back to GPS. */}
        {selectedPlace && (
          <Pressable
            onPress={() => setSelectedPlace(null)}
            style={({ pressed }) => pressed && styles.pressed}
            accessibilityLabel="Use my location">
            <ThemedView type="backgroundElement" style={styles.toolbarButton}>
              <SymbolView
                name={{ ios: 'location.fill', android: 'my_location', web: 'my_location' }}
                tintColor={theme.text}
                size={18}
              />
            </ThemedView>
          </Pressable>
        )}
        <Pressable
          onPress={() => router.push('/search')}
          style={({ pressed }) => pressed && styles.pressed}
          accessibilityLabel="Search city">
          <ThemedView type="backgroundElement" style={styles.toolbarButton}>
            <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} tintColor={theme.text} size={18} />
          </ThemedView>
        </Pressable>
        <Pressable
          onPress={() => router.push('/settings')}
          style={({ pressed }) => pressed && styles.pressed}
          accessibilityLabel="Settings">
          <ThemedView type="backgroundElement" style={styles.toolbarButton}>
            <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }} tintColor={theme.text} size={18} />
          </ThemedView>
        </Pressable>
      </ThemedView>

      <CurrentConditions placeName={place.name ?? 'Your location'} current={current} today={todayRange(daily)} />

      {/* The "location is off" notice only makes sense while we're showing the GPS place. */}
      {!selectedPlace && location.status === 'ready' && location.source === 'fallback' && (
        <ThemedView type="backgroundElement" style={styles.notice}>
          <ThemedText type="small">Location is off, so this is a default city.</ThemedText>
          {/* Once the user picks "Don't allow", apps can't show the dialog again: only Settings can change it. */}
          {!location.canAskAgain && (
            <Pressable onPress={() => Linking.openSettings()}>
              <ThemedText type="linkPrimary">Enable location in Settings</ThemedText>
            </Pressable>
          )}
        </ThemedView>
      )}

      <HourlyForecast hourly={hourly} currentTime={current.time} />
      <DailyForecast daily={daily} />

      <ThemedText type="small" themeColor="textSecondary" style={styles.attribution}>
        Updated {formatClock(weather.fetchedAt)} · Weather data by Open-Meteo.com
      </ThemedText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
  },
  content: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  toolbarButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  notice: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
  },
  attribution: {
    textAlign: 'center',
    marginTop: Spacing.two,
  },
});
