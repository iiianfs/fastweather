import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { getPosition, getTimes } from 'suncalc';
import Svg, { Circle, ClipPath, Defs, Line, Path, Rect } from 'react-native-svg';

import type { ForecastResponse } from '@/api/weather';
import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { Spacing } from '@/constants/theme';
import { formatHour } from '@/utils/format';

const CHART_HEIGHT = 150;
const HORIZON = 0.62; // the horizon line sits at 62% of the chart's height
const SAMPLES = 96; // one point every 15 minutes
const DAY_MS = 24 * 60 * 60 * 1000;

// The sun's real height in the sky over the whole day, as a curve: the part above
// the horizon is daytime (yellow), below is night (gray). The dot is the sun right now.
export function SunCard({ forecast }: { forecast: ForecastResponse }) {
  const sky = useSky();
  const [width, setWidth] = useState(0); // known only after layout

  const { current, daily, latitude, longitude, utc_offset_seconds } = forecast;

  // A local time of the place ("2026-12-14T07:57") as a real moment (UTC milliseconds).
  const toMoment = (localTime: string) => Date.parse(`${localTime}:00Z`) - utc_offset_seconds * 1000;

  // The chart covers 24 hours centered on solar noon (the sun's highest point), not on 12:00:
  // that keeps the peak in the middle and sunrise/sunset symmetric, wherever the city is in its time zone.
  const noon = toMoment(`${current.time.slice(0, 10)}T12:00`);
  const solarNoon = getTimes(new Date(noon), latitude, longitude).solarNoon.getTime();
  const start = solarNoon - DAY_MS / 2;

  // Sun altitude (degrees above the horizon) every 15 minutes, from suncalc.
  const altitudes = Array.from({ length: SAMPLES + 1 }, (_, i) =>
    getPosition(new Date(start + (i / SAMPLES) * DAY_MS), latitude, longitude).altitude,
  );
  const highest = Math.max(10, ...altitudes);
  const lowest = Math.min(-10, ...altitudes);

  // Altitude → y with one scale for the whole curve (two scales would put a corner at the horizon),
  // as big as fits both the highest point above and the lowest point below.
  const horizonY = CHART_HEIGHT * HORIZON;
  const top = 14; // room for the sun's glow at noon
  const scale = Math.min((horizonY - top) / highest, (CHART_HEIGHT - horizonY - 4) / -lowest);
  const y = (alt: number) => horizonY - alt * scale;
  const x = (fractionOfChart: number) => fractionOfChart * width;
  const xAt = (moment: number) => x((moment - start) / DAY_MS);

  const curve = altitudes.map((alt, i) => `${i === 0 ? 'M' : 'L'} ${x(i / SAMPLES).toFixed(1)} ${y(alt).toFixed(1)}`).join(' ');

  // Where the sun is now.
  const nowDate = new Date();
  const now = nowDate.getTime();
  const nowAltitude = getPosition(nowDate, latitude, longitude).altitude;
  const sunUp = nowAltitude > 0;

  // Label positions, kept inside the card even for very early sunrises or late sunsets.
  const labelLeft = (centerX: number) =>
    Math.min(Math.max(centerX - TIME_LABEL_WIDTH / 2, 0), Math.max(width - TIME_LABEL_WIDTH, 0));
  const sunriseLeft = labelLeft(xAt(toMoment(daily.sunrise[0])));
  const sunsetLeft = labelLeft(xAt(toMoment(daily.sunset[0])));

  return (
    <SkyCard style={styles.card}>
      <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <Svg width={width} height={CHART_HEIGHT}>
            <Defs>
              {/* Only the part of the curve above the horizon is painted yellow. */}
              <ClipPath id="aboveHorizon">
                <Rect x={0} y={0} width={width} height={horizonY} />
              </ClipPath>
            </Defs>

            {/* The sky above the horizon is a touch lighter than the ground below. */}
            <Rect x={0} y={0} width={width} height={horizonY} fill="rgba(255, 255, 255, 0.07)" />
            <Line x1={0} y1={horizonY} x2={width} y2={horizonY} stroke={sky.cardBorder} strokeWidth={1} />

            <Path d={curve} stroke="rgba(255, 255, 255, 0.4)" strokeWidth={3} fill="none" strokeLinecap="round" />
            <Path
              d={curve}
              stroke="#FFC83D"
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              clipPath="url(#aboveHorizon)"
            />

            {sunUp && (
              <>
                <Circle cx={xAt(now)} cy={y(nowAltitude)} r={13} fill="#FFC83D" opacity={0.25} />
                <Circle cx={xAt(now)} cy={y(nowAltitude)} r={7} fill="#FFD966" stroke="#FFFFFF" strokeWidth={2} />
              </>
            )}
          </Svg>
        )}
      </View>

      {/* Times centered under the points where the curve crosses the horizon. */}
      <View style={styles.timesRow}>
        <View style={[styles.timeLabel, { left: sunriseLeft }]}>
          <SkyText type="small" secondary>
            Sunrise
          </SkyText>
          <SkyText style={styles.time}>{formatHour(daily.sunrise[0])}</SkyText>
        </View>
        <View style={[styles.timeLabel, { left: sunsetLeft }]}>
          <SkyText type="small" secondary>
            Sunset
          </SkyText>
          <SkyText style={styles.time}>{formatHour(daily.sunset[0])}</SkyText>
        </View>
      </View>
    </SkyCard>
  );
}

const TIME_LABEL_WIDTH = 110;

const styles = StyleSheet.create({
  card: {
    paddingBottom: Spacing.three,
  },
  timesRow: {
    height: 64,
    marginTop: Spacing.two,
  },
  timeLabel: {
    position: 'absolute',
    width: TIME_LABEL_WIDTH,
    alignItems: 'center',
  },
  time: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: 500,
  },
});
