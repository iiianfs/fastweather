// WMO weather interpretation codes used by Open-Meteo's `weather_code`.
// Full table at the bottom of https://open-meteo.com/en/docs
//
// Icons: Meteocons by Bas Milius (MIT license, see assets/weather-icons/LICENSE),
// "fill" style, static SVGs from the @meteocons/svg-static package.

// Every icon has to be listed with a literal require(): Metro (the bundler)
// only includes files it can see at build time, so require(`${name}.svg`) won't work.
const ICONS = {
  'clear-day': require('@/assets/weather-icons/clear-day.svg'),
  'clear-night': require('@/assets/weather-icons/clear-night.svg'),
  'mostly-clear-day': require('@/assets/weather-icons/mostly-clear-day.svg'),
  'mostly-clear-night': require('@/assets/weather-icons/mostly-clear-night.svg'),
  'partly-cloudy-day': require('@/assets/weather-icons/partly-cloudy-day.svg'),
  'partly-cloudy-night': require('@/assets/weather-icons/partly-cloudy-night.svg'),
  overcast: require('@/assets/weather-icons/overcast.svg'),
  fog: require('@/assets/weather-icons/fog.svg'),
  'fog-day': require('@/assets/weather-icons/fog-day.svg'),
  'fog-night': require('@/assets/weather-icons/fog-night.svg'),
  'partly-cloudy-day-drizzle': require('@/assets/weather-icons/partly-cloudy-day-drizzle.svg'),
  'partly-cloudy-night-drizzle': require('@/assets/weather-icons/partly-cloudy-night-drizzle.svg'),
  drizzle: require('@/assets/weather-icons/drizzle.svg'),
  'extreme-drizzle': require('@/assets/weather-icons/extreme-drizzle.svg'),
  sleet: require('@/assets/weather-icons/sleet.svg'),
  'partly-cloudy-day-rain': require('@/assets/weather-icons/partly-cloudy-day-rain.svg'),
  'partly-cloudy-night-rain': require('@/assets/weather-icons/partly-cloudy-night-rain.svg'),
  rain: require('@/assets/weather-icons/rain.svg'),
  'extreme-rain': require('@/assets/weather-icons/extreme-rain.svg'),
  'partly-cloudy-day-snow': require('@/assets/weather-icons/partly-cloudy-day-snow.svg'),
  'partly-cloudy-night-snow': require('@/assets/weather-icons/partly-cloudy-night-snow.svg'),
  snow: require('@/assets/weather-icons/snow.svg'),
  'extreme-snow': require('@/assets/weather-icons/extreme-snow.svg'),
  'thunderstorms-day-rain': require('@/assets/weather-icons/thunderstorms-day-rain.svg'),
  'thunderstorms-night-rain': require('@/assets/weather-icons/thunderstorms-night-rain.svg'),
  'thunderstorms-hail': require('@/assets/weather-icons/thunderstorms-hail.svg'),
  'not-available': require('@/assets/weather-icons/not-available.svg'),
};

export type IconName = keyof typeof ICONS;

type CodeInfo = { label: string; day: IconName; night?: IconName };

const CODES: Record<number, CodeInfo> = {
  0: { label: 'Clear sky', day: 'clear-day', night: 'clear-night' },
  1: { label: 'Mainly clear', day: 'mostly-clear-day', night: 'mostly-clear-night' },
  2: { label: 'Partly cloudy', day: 'partly-cloudy-day', night: 'partly-cloudy-night' },
  3: { label: 'Overcast', day: 'overcast' },
  45: { label: 'Fog', day: 'fog-day', night: 'fog-night' },
  48: { label: 'Rime fog', day: 'fog' },
  51: { label: 'Light drizzle', day: 'partly-cloudy-day-drizzle', night: 'partly-cloudy-night-drizzle' },
  53: { label: 'Drizzle', day: 'drizzle' },
  55: { label: 'Dense drizzle', day: 'extreme-drizzle' },
  56: { label: 'Freezing drizzle', day: 'sleet' },
  57: { label: 'Dense freezing drizzle', day: 'sleet' },
  61: { label: 'Light rain', day: 'partly-cloudy-day-rain', night: 'partly-cloudy-night-rain' },
  63: { label: 'Rain', day: 'rain' },
  65: { label: 'Heavy rain', day: 'extreme-rain' },
  66: { label: 'Freezing rain', day: 'sleet' },
  67: { label: 'Heavy freezing rain', day: 'sleet' },
  71: { label: 'Light snow', day: 'partly-cloudy-day-snow', night: 'partly-cloudy-night-snow' },
  73: { label: 'Snow', day: 'snow' },
  75: { label: 'Heavy snow', day: 'extreme-snow' },
  77: { label: 'Snow grains', day: 'snow' },
  80: { label: 'Light showers', day: 'partly-cloudy-day-rain', night: 'partly-cloudy-night-rain' },
  81: { label: 'Showers', day: 'rain' },
  82: { label: 'Violent showers', day: 'extreme-rain' },
  85: { label: 'Snow showers', day: 'partly-cloudy-day-snow', night: 'partly-cloudy-night-snow' },
  86: { label: 'Heavy snow showers', day: 'extreme-snow' },
  95: { label: 'Thunderstorm', day: 'thunderstorms-day-rain', night: 'thunderstorms-night-rain' },
  96: { label: 'Thunderstorm with hail', day: 'thunderstorms-hail' },
  99: { label: 'Thunderstorm with heavy hail', day: 'thunderstorms-hail' },
};

export function describeWeatherCode(code: number): string {
  return CODES[code]?.label ?? 'Unknown';
}

// Returns the image source to pass to <Image source={...} />.
// isDay defaults to true: daily forecasts have no day/night.
export function weatherIcon(code: number, isDay = true) {
  const info = CODES[code];
  if (!info) return ICONS['not-available'];
  return ICONS[isDay ? info.day : (info.night ?? info.day)];
}
