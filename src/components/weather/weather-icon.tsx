import { Image } from 'expo-image';

import { describeWeatherCode, weatherIcon } from '@/utils/weather-codes';

type Props = {
  code: number; // WMO weather code
  isDay?: boolean;
  size: number;
};

// One place that knows how to draw a weather icon, so the screens only say
// "code 61, 48px" and never deal with image files.
export function WeatherIcon({ code, isDay = true, size }: Props) {
  return (
    <Image
      source={weatherIcon(code, isDay)}
      style={{ width: size, height: size }}
      contentFit="contain"
      // Screen readers say "Light rain" instead of nothing.
      accessibilityLabel={describeWeatherCode(code)}
    />
  );
}
