import LottieView, { type AnimationObject } from 'lottie-react-native';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { WeatherIcon } from '@/components/weather/weather-icon';
import { describeWeatherCode, weatherIconName, type IconName } from '@/utils/weather-codes';

// Animated Meteocons (Lottie JSON, MIT license, see assets/weather-icons/animated/LICENSE).
// Same names as the static SVGs. Literal require()s so Metro bundles each file.
const ANIMATIONS: Record<IconName, AnimationObject> = {
  'clear-day': require('@/assets/weather-icons/animated/clear-day.json'),
  'clear-night': require('@/assets/weather-icons/animated/clear-night.json'),
  'mostly-clear-day': require('@/assets/weather-icons/animated/mostly-clear-day.json'),
  'mostly-clear-night': require('@/assets/weather-icons/animated/mostly-clear-night.json'),
  'partly-cloudy-day': require('@/assets/weather-icons/animated/partly-cloudy-day.json'),
  'partly-cloudy-night': require('@/assets/weather-icons/animated/partly-cloudy-night.json'),
  overcast: require('@/assets/weather-icons/animated/overcast.json'),
  fog: require('@/assets/weather-icons/animated/fog.json'),
  'fog-day': require('@/assets/weather-icons/animated/fog-day.json'),
  'fog-night': require('@/assets/weather-icons/animated/fog-night.json'),
  'partly-cloudy-day-drizzle': require('@/assets/weather-icons/animated/partly-cloudy-day-drizzle.json'),
  'partly-cloudy-night-drizzle': require('@/assets/weather-icons/animated/partly-cloudy-night-drizzle.json'),
  drizzle: require('@/assets/weather-icons/animated/drizzle.json'),
  'extreme-drizzle': require('@/assets/weather-icons/animated/extreme-drizzle.json'),
  sleet: require('@/assets/weather-icons/animated/sleet.json'),
  'partly-cloudy-day-rain': require('@/assets/weather-icons/animated/partly-cloudy-day-rain.json'),
  'partly-cloudy-night-rain': require('@/assets/weather-icons/animated/partly-cloudy-night-rain.json'),
  rain: require('@/assets/weather-icons/animated/rain.json'),
  'extreme-rain': require('@/assets/weather-icons/animated/extreme-rain.json'),
  'partly-cloudy-day-snow': require('@/assets/weather-icons/animated/partly-cloudy-day-snow.json'),
  'partly-cloudy-night-snow': require('@/assets/weather-icons/animated/partly-cloudy-night-snow.json'),
  snow: require('@/assets/weather-icons/animated/snow.json'),
  'extreme-snow': require('@/assets/weather-icons/animated/extreme-snow.json'),
  'thunderstorms-day-rain': require('@/assets/weather-icons/animated/thunderstorms-day-rain.json'),
  'thunderstorms-night-rain': require('@/assets/weather-icons/animated/thunderstorms-night-rain.json'),
  'thunderstorms-hail': require('@/assets/weather-icons/animated/thunderstorms-hail.json'),
  'not-available': require('@/assets/weather-icons/animated/not-available.json'),
};

type Props = {
  code: number;
  isDay?: boolean;
  size: number;
};

// The big icon for the current weather. Only this one is animated: two dozen Lottie
// animations in the hourly strip would cost battery for little benefit.
export function AnimatedWeatherIcon({ code, isDay = true, size }: Props) {
  // Respect the phone's "Remove animations" accessibility setting: show the still icon instead.
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return <WeatherIcon code={code} isDay={isDay} size={size} onSky />;
  }

  const name = weatherIconName(code, isDay);
  return (
    // LottieView doesn't take accessibility props, so the wrapper carries the description.
    <View accessible accessibilityRole="image" accessibilityLabel={describeWeatherCode(code)}>
      <LottieView
        // A new key restarts the animation cleanly when the weather changes.
        key={name}
        source={ANIMATIONS[name]}
        autoPlay
        loop
        style={{ width: size, height: size }}
      />
    </View>
  );
}
