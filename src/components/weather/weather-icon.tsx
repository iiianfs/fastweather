import { Image } from 'expo-image';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { describeWeatherCode, weatherIcon } from '@/utils/weather-codes';

type Props = {
  code: number; // WMO weather code
  isDay?: boolean;
  size: number;
};

// One place that knows how to draw a weather icon, so the screens only say
// "code 61, 48px" and never deal with image files.
export function WeatherIcon({ code, isDay = true, size }: Props) {
  // Light mode gets the darker-cloud versions so they stand out on light cards.
  const scheme = useColorScheme() === 'light' ? 'light' : 'dark';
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
