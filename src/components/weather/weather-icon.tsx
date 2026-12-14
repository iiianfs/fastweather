import { Image } from 'expo-image';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { describeWeatherCode, weatherIcon } from '@/utils/weather-codes';

type Props = {
  code: number; // WMO weather code
  isDay?: boolean;
  size: number;
  // On a sky gradient the original white-cloud icons always stand out,
  // so the light-mode (darker cloud) versions are only for plain light backgrounds.
  onSky?: boolean;
};

// One place that knows how to draw a weather icon, so the screens only say
// "code 61, 48px" and never deal with image files.
export function WeatherIcon({ code, isDay = true, size, onSky = false }: Props) {
  const scheme = useColorScheme() === 'light' && !onSky ? 'light' : 'dark';
  return (
    <Image
      source={weatherIcon(code, isDay, scheme)}
      style={{ width: size, height: size }}
      contentFit="contain"
      // Screen readers say "Light rain" instead of nothing.
      accessibilityLabel={describeWeatherCode(code)}
    />
  );
}
