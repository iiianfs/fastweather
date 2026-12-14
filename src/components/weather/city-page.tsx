import { ActivityIndicator, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyBackground, SkyCard, SkyText } from '@/components/sky/sky';
import { CurrentConditions, todayRange } from '@/components/weather/current-conditions';
import { DailyForecast } from '@/components/weather/daily-forecast';
import { HourlyForecast } from '@/components/weather/hourly-forecast';
import { RadarPreview } from '@/components/weather/radar-preview';
import { MoonCard } from '@/components/weather/moon-card';
import { SunCard } from '@/components/weather/sun-card';
import { WeatherDetails } from '@/components/weather/weather-details';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import type { CityPage as CityPageData } from '@/context/weather-context';
import { useForecast } from '@/hooks/use-forecast';
import type { LocationState } from '@/hooks/use-location';
import { formatClock } from '@/utils/format';

type Props = {
  page: CityPageData;
  location: LocationState; // for the "location is off" notice on My Location
  width: number; // each page is exactly one screen wide, for paging
  bottomBarHeight: number; // space to leave under the content for Home's bottom bar
};

// One city's full forecast on its own sky. Home shows one of these per city, side by side.
export function CityPage({ page, location, width, bottomBarHeight }: Props) {
  const { place } = page;
  const { state, refresh, refreshing } = useForecast(place?.latitude ?? null, place?.longitude ?? null);

  const safeArea = useSafeAreaInsets();
  const insets = { ...safeArea, bottom: safeArea.bottom + bottomBarHeight + Spacing.three };
  const platformPadding = Platform.select({
    android: { paddingTop: insets.top, paddingBottom: insets.bottom },
    web: { paddingTop: Spacing.six, paddingBottom: Spacing.four },
  });

  // Loading or error: still on a sky, so swiping through pages never flashes white/black.
  if (!place || state.status !== 'ready') {
    return (
      <View style={{ width }}>
        <SkyBackground code={0} isDay>
          <View style={styles.centered}>
            {state.status === 'error' ? (
              <>
                <SkyText>Could not load the weather</SkyText>
                <SkyText type="small" secondary>
                  {state.message}
                </SkyText>
              </>
            ) : (
              <ActivityIndicator size="large" color="#FFFFFF" />
            )}
          </View>
        </SkyBackground>
      </View>
    );
  }

  const { current, hourly, daily } = state.forecast;

  return (
    <View style={{ width }}>
      {/* The page's sky matches its own weather and time of day. */}
      <SkyBackground code={current.weather_code} isDay={current.is_day === 1}>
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
          <CurrentConditions
            caption={page.isMyLocation ? 'MY LOCATION' : undefined}
            placeName={place.name ?? 'Your location'}
            current={current}
            today={todayRange(daily)}
          />

          {/* The "location is off" notice only makes sense on My Location. */}
          {page.isMyLocation && location.status === 'ready' && location.source === 'fallback' && (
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
          <RadarPreview place={place} />
          <WeatherDetails forecast={state.forecast} />
          <SunCard forecast={state.forecast} />
          <MoonCard forecast={state.forecast} />

          <SkyText type="small" secondary style={styles.attribution}>
            Updated {formatClock(state.fetchedAt)} · Weather data by Open-Meteo.com
          </SkyText>
        </ScrollView>
      </SkyBackground>
    </View>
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
