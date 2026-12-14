import { ScrollView, StyleSheet } from 'react-native';

import type { HourlyWeather } from '@/api/weather';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WeatherIcon } from '@/components/weather/weather-icon';
import { Spacing } from '@/constants/theme';
import { formatHour, formatTemp } from '@/utils/format';

type Props = {
  hourly: HourlyWeather;
  currentTime: string; // current.time, e.g. "2026-12-14T17:15"
  hours?: number;
};

export function HourlyForecast({ hourly, currentTime, hours = 24 }: Props) {
  // hourly.time starts at midnight today. Find the current hour and show the next `hours` from there.
  // Comparing ISO strings works because they sort the same as the dates they represent.
  const currentHour = currentTime.slice(0, 13) + ':00'; // "2026-12-14T17:15" → "2026-12-14T17:00"
  const start = Math.max(0, hourly.time.findIndex((t) => t >= currentHour));
  const indexes = hourly.time.slice(start, start + hours).map((_, i) => start + i);

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
        NEXT {hours} HOURS
      </ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {indexes.map((i, position) => {
          const rain = hourly.precipitation_probability[i];
          return (
            // key must be unique and stable: the time string is both.
            <ThemedView key={hourly.time[i]} type="backgroundElement" style={styles.hour}>
              <ThemedText type="small">{position === 0 ? 'Now' : formatHour(hourly.time[i])}</ThemedText>
              <WeatherIcon code={hourly.weather_code[i]} isDay={hourly.is_day[i] === 1} size={40} />
              {/* Only show rain chance when it's worth noticing. */}
              <ThemedText type="small" style={styles.rain}>
                {rain >= 20 ? `${rain}%` : ' '}
              </ThemedText>
              <ThemedText type="smallBold">{formatTemp(hourly.temperature_2m[i])}</ThemedText>
            </ThemedView>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
  },
  heading: {
    paddingHorizontal: Spacing.three,
    marginBottom: Spacing.two,
  },
  row: {
    paddingHorizontal: Spacing.two,
  },
  hour: {
    alignItems: 'center',
    width: 56,
    gap: Spacing.one,
  },
  rain: {
    color: '#3c87f7',
  },
});
