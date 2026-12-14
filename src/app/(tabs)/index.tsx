import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyBackground, SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CurrentConditions, todayRange } from '@/components/weather/current-conditions';
import { DailyForecast } from '@/components/weather/daily-forecast';
import { HourlyForecast } from '@/components/weather/hourly-forecast';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useSelectedPlace } from '@/context/place-context';
import { useForecast } from '@/hooks/use-forecast';
import { useLocation } from '@/hooks/use-location';
import { formatClock } from '@/utils/format';

export default function HomeScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { selectedPlace, setSelectedPlace, hydrated } = useSelectedPlace();
  const location = useLocation();

  // A city picked in Search wins; otherwise use the GPS (or fallback) place.
  // Wait for the saved city to be read first, so we don't load the wrong place and then jump.
  const gpsPlace = location.status === 'ready' ? location.place : null;
  const place = hydrated ? (selectedPlace ?? gpsPlace) : null;
  const { state: weather, refresh, refreshing } = useForecast(place?.latitude ?? null, place?.longitude ?? null);

  // Keep content clear of the notch/status bar and the tab bar.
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
    // The whole screen is a sky that matches the current weather and time of day.
    <SkyBackground code={current.weather_code} isDay={current.is_day === 1}>
      {/* White status bar icons over the sky, only while this tab is on screen. */}
      {isFocused && <StatusBar style="light" />}
      <ScrollView
        contentInset={insets} // iOS
        contentContainerStyle={[styles.content, platformPadding]}
        // Pull down from the top to fetch the forecast again.
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            progressViewOffset={insets.top} // Android: show the spinner below the status bar
            tintColor="#FFFFFF"
          />
        }>
        <View style={styles.toolbar}>
          {/* Only offered when a searched city is showing: tapping it goes back to GPS. */}
          {selectedPlace && (
            <ToolbarButton
              label="Use my location"
              icon={{ ios: 'location.fill', android: 'my_location', web: 'my_location' }}
              onPress={() => setSelectedPlace(null)}
            />
          )}
          <ToolbarButton
            label="Search city"
            icon={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            onPress={() => router.push('/search')}
          />
          <ToolbarButton
            label="Settings"
            icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
            onPress={() => router.push('/settings')}
          />
        </View>

        <CurrentConditions placeName={place.name ?? 'Your location'} current={current} today={todayRange(daily)} />

        {/* The "location is off" notice only makes sense while we're showing the GPS place. */}
        {!selectedPlace && location.status === 'ready' && location.source === 'fallback' && (
          <SkyCard style={styles.notice}>
            <SkyText type="small">Location is off, so this is a default city.</SkyText>
            {/* Once the user picks "Don't allow", apps can't show the dialog again: only Settings can change it. */}
            {!location.canAskAgain && (
              <Pressable onPress={() => Linking.openSettings()}>
                <SkyText type="smallBold" style={styles.link}>
                  Enable location in Settings
                </SkyText>
              </Pressable>
            )}
          </SkyCard>
        )}

        <HourlyForecast hourly={hourly} currentTime={current.time} />
        <DailyForecast daily={daily} />

        <SkyText type="small" secondary style={styles.attribution}>
          Updated {formatClock(weather.fetchedAt)} · Weather data by Open-Meteo.com
        </SkyText>
      </ScrollView>
    </SkyBackground>
  );
}

type SymbolName = React.ComponentProps<typeof SymbolView>['name'];

// Round frosted button in the top bar.
function ToolbarButton({ label, icon, onPress }: { label: string; icon: SymbolName; onPress: () => void }) {
  const sky = useSky();
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} style={({ pressed }) => pressed && styles.pressed}>
      <SkyCard style={styles.toolbarButton}>
        <SymbolView name={icon} tintColor={sky.text} size={18} />
      </SkyCard>
    </Pressable>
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
    alignItems: 'center',
    gap: Spacing.one,
  },
  link: {
    textDecorationLine: 'underline',
  },
  attribution: {
    textAlign: 'center',
    marginTop: Spacing.two,
  },
});
