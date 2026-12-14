import { StyleSheet } from 'react-native';

import type { CurrentWeather, DailyWeather } from '@/api/weather';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WeatherIcon } from '@/components/weather/weather-icon';
import { Spacing } from '@/constants/theme';
import { formatTemp } from '@/utils/format';
import { describeWeatherCode } from '@/utils/weather-codes';

type Props = {
  placeName: string;
  current: CurrentWeather;
  today: { max: number; min: number };
};

export function CurrentConditions({ placeName, current, today }: Props) {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle" style={styles.center}>
        {placeName}
      </ThemedText>
      <WeatherIcon code={current.weather_code} isDay={current.is_day === 1} size={128} />
      <ThemedText type="title">{formatTemp(current.temperature_2m)}</ThemedText>
      <ThemedText>{describeWeatherCode(current.weather_code)}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        H {formatTemp(today.max)} · L {formatTemp(today.min)}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
        Feels like {formatTemp(current.apparent_temperature)} · Humidity {current.relative_humidity_2m}% · Wind{' '}
        {Math.round(current.wind_speed_10m)} km/h
      </ThemedText>
    </ThemedView>
  );
}

// Helper so the screen doesn't have to dig into the parallel arrays itself.
export function todayRange(daily: DailyWeather) {
  return { max: daily.temperature_2m_max[0], min: daily.temperature_2m_min[0] };
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
  },
  center: {
    textAlign: 'center',
  },
});
