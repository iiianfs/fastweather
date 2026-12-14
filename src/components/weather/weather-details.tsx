import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { aqiCategory, mainPollutant } from '@/api/air-quality';
import type { ForecastResponse } from '@/api/weather';
import { SkyText, useSky } from '@/components/sky/sky';
import { DetailCard, DetailGrid } from '@/components/weather/detail-card';
import { useAirQuality } from '@/hooks/use-air-quality';
import { formatTemp } from '@/utils/format';
import {
  compassPoint,
  feelsLikeNote,
  formatDistance,
  formatRain,
  pressureTrend,
  uvCategory,
  visibilityNote,
} from '@/utils/details';

// The grid of detail tiles under the forecast, like the iOS Weather app.
export function WeatherDetails({ forecast }: { forecast: ForecastResponse }) {
  const { current, daily } = forecast;
  const tomorrowRain = daily.precipitation_sum[1] ?? 0;
  const trend = pressureTrend(forecast);
  const air = useAirQuality(forecast.latitude, forecast.longitude);

  return (
    <DetailGrid
      cards={[
        // Air quality comes from a second request; until it arrives (or if it fails) the tile is left out.
        air && (
          <DetailCard
            key="air"
            icon={{ ios: 'aqi.medium', android: 'airwave', web: 'airwave' }}
            title="AIR QUALITY"
            value={String(air.us_aqi)}
            label={aqiCategory(air.us_aqi).label}
            footer={`Main pollutant: ${mainPollutant(air)}.`}>
            <AqiBar aqi={air.us_aqi} />
          </DetailCard>
        ),

        <DetailCard
          key="uv"
          icon={{ ios: 'sun.max.fill', android: 'light_mode', web: 'light_mode' }}
          title="UV INDEX"
          value={String(Math.round(current.uv_index))}
          label={uvCategory(current.uv_index)}
          footer={`Today's max: ${Math.round(daily.uv_index_max[0])}`}>
          <UvBar uv={current.uv_index} />
        </DetailCard>,

        <DetailCard
          key="wind"
          icon={{ ios: 'wind', android: 'air', web: 'air' }}
          title="WIND"
          value={`${Math.round(current.wind_speed_10m)} km/h`}
          label={`From the ${compassPoint(current.wind_direction_10m)}`}
          footer={`Gusts up to ${Math.round(current.wind_gusts_10m)} km/h`}>
          <WindArrow fromDegrees={current.wind_direction_10m} />
        </DetailCard>,

        <DetailCard
          key="rain"
          icon={{ ios: 'drop.fill', android: 'water_drop', web: 'water_drop' }}
          title="PRECIPITATION"
          value={formatRain(daily.precipitation_sum[0])}
          label="Today"
          footer={tomorrowRain > 0 ? `${formatRain(tomorrowRain)} expected tomorrow.` : 'None expected tomorrow.'}
        />,

        <DetailCard
          key="feels"
          icon={{ ios: 'thermometer.medium', android: 'thermostat', web: 'thermostat' }}
          title="FEELS LIKE"
          value={formatTemp(current.apparent_temperature)}
          footer={feelsLikeNote(
            current.temperature_2m,
            current.apparent_temperature,
            current.relative_humidity_2m,
            current.wind_speed_10m,
          )}
        />,

        <DetailCard
          key="humidity"
          icon={{ ios: 'humidity.fill', android: 'humidity_percentage', web: 'humidity_percentage' }}
          title="HUMIDITY"
          value={`${current.relative_humidity_2m}%`}
          footer={`The dew point is ${formatTemp(current.dew_point_2m)} right now.`}
        />,

        <DetailCard
          key="visibility"
          icon={{ ios: 'eye.fill', android: 'visibility', web: 'visibility' }}
          title="VISIBILITY"
          value={formatDistance(current.visibility)}
          footer={visibilityNote(current.visibility / 1000)}
        />,

        <DetailCard
          key="pressure"
          icon={{ ios: 'gauge.with.dots.needle.33percent', android: 'speed', web: 'speed' }}
          title="PRESSURE"
          value={`${Math.round(current.pressure_msl)}`}
          label="hPa"
          footer={trend === 'Steady' ? 'Steady over the last 3 hours.' : `${trend} over the last 3 hours.`}
        />,

      ].filter(Boolean)}
    />
  );
}

// US AQI scale from green (good) to maroon (hazardous), with a dot at the current value.
function AqiBar({ aqi }: { aqi: number }) {
  const position = Math.min(aqi / 300, 1) * 100;
  return (
    <View style={[styles.uvTrack, styles.aqiTrack]}>
      <View style={[styles.uvDot, { left: `${position}%` }]} />
    </View>
  );
}

// UV scale from green (low) to purple (extreme), with a dot at today's value.
function UvBar({ uv }: { uv: number }) {
  const position = Math.min(uv / 11, 1) * 100;
  return (
    <View style={styles.uvTrack}>
      <View style={[styles.uvDot, { left: `${position}%` }]} />
    </View>
  );
}

// A small compass: the arrow points where the wind is blowing TO (opposite of where it comes from).
function WindArrow({ fromDegrees }: { fromDegrees: number }) {
  const sky = useSky();
  return (
    <View style={[styles.compass, { borderColor: sky.cardBorder }]}>
      <SkyText type="caption" secondary style={styles.north}>
        N
      </SkyText>
      <View style={{ transform: [{ rotate: `${fromDegrees + 180}deg` }] }}>
        <SymbolView name={{ ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' }} tintColor={sky.text} size={22} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  uvTrack: {
    height: 5,
    borderRadius: 3,
    backgroundImage: 'linear-gradient(90deg, #4CD964 0%, #FFCC00 30%, #FF9500 55%, #FF3B30 75%, #AF52DE 100%)',
  },
  uvDot: {
    position: 'absolute',
    top: -2.5,
    width: 10,
    height: 10,
    marginLeft: -5, // center the dot on its position
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.35)',
  },
  aqiTrack: {
    backgroundImage: 'linear-gradient(90deg, #4CD964 0%, #FFCC00 17%, #FF9500 33%, #FF3B30 50%, #AF52DE 67%, #7E0023 100%)',
  },
  compass: {
    alignSelf: 'flex-end',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  north: {
    position: 'absolute',
    top: 1,
    fontSize: 9,
    lineHeight: 11,
  },
});
