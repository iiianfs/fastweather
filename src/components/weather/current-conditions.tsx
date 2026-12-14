import { StyleSheet, View } from 'react-native';

import type { CurrentWeather, DailyWeather } from '@/api/weather';
import { SkyText } from '@/components/sky/sky';
import { AnimatedWeatherIcon } from '@/components/weather/animated-weather-icon';
import { Spacing } from '@/constants/theme';
import { formatTemp } from '@/utils/format';
import { describeWeatherCode } from '@/utils/weather-codes';

type Props = {
  placeName: string;
  current: CurrentWeather;
  today: { max: number; min: number };
};

// The headline: place, big temperature, conditions, today's high/low.
export function CurrentConditions({ placeName, current, today }: Props) {
  return (
    <View style={styles.container}>
      <SkyText type="subtitle" style={styles.center} numberOfLines={1}>
        {placeName}
      </SkyText>
      <AnimatedWeatherIcon code={current.weather_code} isDay={current.is_day === 1} size={120} />
      <SkyText type="huge" style={styles.temperature}>
        {formatTemp(current.temperature_2m)}
      </SkyText>
      <SkyText style={styles.center}>{describeWeatherCode(current.weather_code)}</SkyText>
      <SkyText>
        H:{formatTemp(today.max)}  L:{formatTemp(today.min)}
      </SkyText>
      <SkyText type="small" secondary style={[styles.center, styles.details]}>
        Feels like {formatTemp(current.apparent_temperature)} · Humidity {current.relative_humidity_2m}% · Wind{' '}
        {Math.round(current.wind_speed_10m)} km/h
      </SkyText>
    </View>
  );
}

// Helper so the screen doesn't have to dig into the parallel arrays itself.
export function todayRange(daily: DailyWeather) {
  return { max: daily.temperature_2m_max[0], min: daily.temperature_2m_min[0] };
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  center: {
    textAlign: 'center',
  },
  temperature: {
    // Thin digits have extra space on the left of the ° sign; nudge it to look centered.
    marginLeft: Spacing.three,
    marginTop: -Spacing.three,
  },
  details: {
    marginTop: Spacing.two,
  },
});
