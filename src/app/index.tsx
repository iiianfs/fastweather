import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CurrentConditions, todayRange } from '@/components/weather/current-conditions';
import { DailyForecast } from '@/components/weather/daily-forecast';
import { HourlyForecast } from '@/components/weather/hourly-forecast';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useForecast } from '@/hooks/use-forecast';
import { useLocation } from '@/hooks/use-location';
import { useTheme } from '@/hooks/use-theme';

export default function HomeScreen() {
  const location = useLocation();
  const place = location.status === 'ready' ? location.place : null;
  const weather = useForecast(place?.latitude ?? null, place?.longitude ?? null);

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

  // Still waiting for the location or for the forecast.
  if (location.status === 'loading' || weather.status === 'loading') {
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
      contentContainerStyle={[styles.content, platformPadding]}>
      <CurrentConditions
        placeName={location.place.name ?? 'Your location'}
        current={current}
        today={todayRange(daily)}
      />

      {location.source === 'fallback' && (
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
        Weather data by Open-Meteo.com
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
