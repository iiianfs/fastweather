import { ScrollView, StyleSheet, View } from 'react-native';

import type { HourlyWeather } from '@/api/weather';
import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { WeatherIcon } from '@/components/weather/weather-icon';
import { Spacing } from '@/constants/theme';
import { usePagerLock } from '@/context/pager-lock';
import { formatHour, formatTemp } from '@/utils/format';

type Props = {
  hourly: HourlyWeather;
  currentTime: string; // current.time, e.g. "2026-12-14T17:15"
  hours?: number;
};

export function HourlyForecast({ hourly, currentTime, hours = 24 }: Props) {
  const sky = useSky();
  const pagerLock = usePagerLock();

  // hourly.time starts at midnight today. Find the current hour and show the next `hours` from there.
  // Comparing ISO strings works because they sort the same as the dates they represent.
  const currentHour = currentTime.slice(0, 13) + ':00'; // "2026-12-14T17:15" → "2026-12-14T17:00"
  const start = Math.max(0, hourly.time.findIndex((t) => t >= currentHour));
  const indexes = hourly.time.slice(start, start + hours).map((_, i) => start + i);

  return (
    <SkyCard style={styles.card}>
      <SkyText type="caption" secondary style={styles.heading}>
        NEXT {hours} HOURS
      </SkyText>
      <View style={[styles.divider, { backgroundColor: sky.cardBorder }]} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        nestedScrollEnabled
        // While a finger is on the strip, Home stops switching cities so this strip gets the swipe.
        onTouchStart={pagerLock.lock}
        onTouchEnd={pagerLock.unlock}
        onTouchCancel={pagerLock.unlock}
        onScrollEndDrag={pagerLock.unlock}>
        {indexes.map((i, position) => {
          const rain = hourly.precipitation_probability[i];
          return (
            // key must be unique and stable: the time string is both.
            <View key={hourly.time[i]} style={styles.hour}>
              <SkyText type="smallBold">{position === 0 ? 'Now' : formatHour(hourly.time[i])}</SkyText>
              <WeatherIcon code={hourly.weather_code[i]} isDay={hourly.is_day[i] === 1} size={46} onSky />
              {/* Only show rain chance when it's worth noticing. */}
              <SkyText type="small" style={styles.rain}>
                {rain >= 20 ? `${rain}%` : ' '}
              </SkyText>
              <SkyText type="default">{formatTemp(hourly.temperature_2m[i])}</SkyText>
            </View>
          );
        })}
      </ScrollView>
    </SkyCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: Spacing.three,
  },
  heading: {
    paddingHorizontal: Spacing.three,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    marginBottom: Spacing.three,
  },
  row: {
    paddingHorizontal: Spacing.two,
  },
  hour: {
    alignItems: 'center',
    width: 62,
    gap: Spacing.one,
  },
  rain: {
    color: '#8FD3FF',
  },
});
