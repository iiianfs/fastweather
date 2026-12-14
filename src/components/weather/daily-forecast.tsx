import { StyleSheet, View } from 'react-native';

import type { DailyWeather } from '@/api/weather';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WeatherIcon } from '@/components/weather/weather-icon';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatTemp, formatWeekday } from '@/utils/format';

type Props = {
  daily: DailyWeather;
};

export function DailyForecast({ daily }: Props) {
  const theme = useTheme();

  // Coldest and warmest temperature of the whole week, so every day's bar
  // is drawn on the same scale and you can compare days at a glance.
  const weekMin = Math.min(...daily.temperature_2m_min);
  const weekMax = Math.max(...daily.temperature_2m_max);
  const span = weekMax - weekMin || 1; // avoid dividing by 0

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.heading}>
        {daily.time.length}-DAY FORECAST
      </ThemedText>

      {daily.time.map((day, i) => {
        const min = daily.temperature_2m_min[i];
        const max = daily.temperature_2m_max[i];
        const rain = daily.precipitation_probability_max[i];

        // Where this day's range sits on the week's scale, as percentages of the track.
        const left = ((min - weekMin) / span) * 100;
        const width = ((max - min) / span) * 100;

        return (
          <ThemedView key={day} type="backgroundElement" style={styles.row}>
            <ThemedText style={styles.day}>{i === 0 ? 'Today' : formatWeekday(day)}</ThemedText>
            <View style={styles.iconColumn}>
              <WeatherIcon code={daily.weather_code[i]} size={32} />
              {rain >= 20 && <ThemedText style={styles.rain}>{rain}%</ThemedText>}
            </View>
            <ThemedText type="small" themeColor="textSecondary" style={styles.temp}>
              {formatTemp(min)}
            </ThemedText>
            <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
              <View style={[styles.range, { left: `${left}%`, width: `${width}%` }]} />
            </View>
            <ThemedText type="smallBold" style={styles.temp}>
              {formatTemp(max)}
            </ThemedText>
          </ThemedView>
        );
      })}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  heading: {
    marginBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  day: {
    width: 56,
  },
  iconColumn: {
    width: 40,
    alignItems: 'center',
  },
  rain: {
    fontSize: 11,
    lineHeight: 14,
    color: '#3c87f7',
  },
  temp: {
    width: 36,
    textAlign: 'center',
  },
  track: {
    flex: 1, // takes all the space left in the row
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  range: {
    position: 'absolute', // placed with left/width inside the track
    top: 0,
    bottom: 0,
    borderRadius: 3,
    backgroundColor: '#f5a623',
  },
});
