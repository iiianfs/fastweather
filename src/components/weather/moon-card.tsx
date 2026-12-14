import { StyleSheet, View } from 'react-native';
import { getMoonTimes } from 'suncalc';

import type { ForecastResponse } from '@/api/weather';
import { SkyCard, SkyText } from '@/components/sky/sky';
import { MoonDrawing } from '@/components/weather/moon-drawing';
import { Spacing } from '@/constants/theme';
import { moonCycle, moonPhase } from '@/utils/moon';

// A moment as the place's 24-hour clock time, e.g. "22:20".
function formatInZone(date: Date | undefined, timeZone: string): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  const options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  try {
    return date.toLocaleTimeString([], { ...options, timeZone });
  } catch {
    return date.toLocaleTimeString([], options); // phone's time zone if the place's isn't supported
  }
}

// The moon as it looks tonight, its phase name, and when it rises and sets at this place.
export function MoonCard({ forecast }: { forecast: ForecastResponse }) {
  const now = new Date();
  const phase = moonPhase(now);
  const times = getMoonTimes(now, forecast.latitude, forecast.longitude);

  return (
    <SkyCard style={styles.card}>
      <View style={styles.left}>
        <MoonDrawing cycle={moonCycle(now)} size={120} southern={forecast.latitude < 0} />
        <SkyText style={styles.phase}>{phase.label}</SkyText>
      </View>
      {/* The times are centered in the right half, as the moon is in the left half. */}
      <View style={styles.right}>
        <View style={styles.times}>
          <View>
            <SkyText secondary>Moonrise</SkyText>
            <SkyText style={styles.time}>
              {times.alwaysDown ? '—' : formatInZone(times.rise, forecast.timezone)}
            </SkyText>
          </View>
          <View>
            <SkyText secondary>Moonset</SkyText>
            <SkyText style={styles.time}>{times.alwaysUp ? '—' : formatInZone(times.set, forecast.timezone)}</SkyText>
          </View>
        </View>
      </View>
    </SkyCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.three,
  },
  left: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.two,
  },
  phase: {
    textAlign: 'center',
  },
  right: {
    flex: 1,
    alignItems: 'center', // centers the block of times in this half…
  },
  times: {
    gap: Spacing.three, // …while the labels and times inside stay left-aligned with each other
  },
  time: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: 500,
  },
});
