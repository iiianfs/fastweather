import { StyleSheet, View } from 'react-native';

import type { DailyWeather } from '@/api/weather';
import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { WeatherIcon } from '@/components/weather/weather-icon';
import { TEMPERATURE_GRADIENT } from '@/constants/sky';
import { Spacing } from '@/constants/theme';
import { formatTemp, formatWeekday } from '@/utils/format';

type Props = {
  daily: DailyWeather;
};

export function DailyForecast({ daily }: Props) {
  const sky = useSky();

  // Coldest and warmest temperature of the whole week, so every day's bar
  // is drawn on the same scale and you can compare days at a glance.
  const weekMin = Math.min(...daily.temperature_2m_min);
  const weekMax = Math.max(...daily.temperature_2m_max);
  const span = weekMax - weekMin || 1; // avoid dividing by 0

  return (
    <SkyCard style={styles.card}>
      <SkyText type="caption" secondary>
        {daily.time.length}-DAY FORECAST
      </SkyText>

      {daily.time.map((day, i) => {
        const min = daily.temperature_2m_min[i];
        const max = daily.temperature_2m_max[i];
        const rain = daily.precipitation_probability_max[i];

        // Where this day's range sits on the week's scale, as percentages of the track.
        const left = ((min - weekMin) / span) * 100;
        const width = Math.max(((max - min) / span) * 100, 4); // never thinner than a dot

        return (
          <View key={day} style={[styles.row, { borderTopColor: sky.cardBorder }]}>
            <SkyText style={styles.day}>{i === 0 ? 'Today' : formatWeekday(day)}</SkyText>
            <View style={styles.iconColumn}>
              <WeatherIcon code={daily.weather_code[i]} size={42} onSky />
              {rain >= 20 && <SkyText style={styles.rain}>{rain}%</SkyText>}
            </View>
            <SkyText secondary style={styles.temp}>
              {formatTemp(min)}
            </SkyText>
            <View style={[styles.track, { backgroundColor: sky.track }]}>
              <View style={[styles.range, { left: `${left}%`, width: `${width}%`, backgroundImage: TEMPERATURE_GRADIENT }]} />
            </View>
            <SkyText style={styles.temp}>{formatTemp(max)}</SkyText>
          </View>
        );
      })}
    </SkyCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  day: {
    width: 56,
  },
  iconColumn: {
    width: 48,
    alignItems: 'center',
  },
  rain: {
    fontSize: 11,
    lineHeight: 14,
    color: '#8FD3FF',
  },
  temp: {
    width: 36,
    textAlign: 'center',
  },
  track: {
    flex: 1, // takes all the space left in the row
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  range: {
    position: 'absolute', // placed with left/width inside the track
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
});
