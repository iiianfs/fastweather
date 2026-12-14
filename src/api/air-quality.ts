// Open-Meteo air quality API: https://open-meteo.com/en/docs/air-quality-api
// Same terms as the forecast API: free for non-commercial use, no key, attribution required.

const BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

// US AQI: one 0–500 scale, plus a sub-index per pollutant. The overall AQI is the worst sub-index.
export type AirQuality = {
  time: string;
  us_aqi: number;
  us_aqi_pm2_5: number;
  us_aqi_pm10: number;
  us_aqi_ozone: number;
  us_aqi_nitrogen_dioxide: number;
  us_aqi_sulphur_dioxide: number;
  us_aqi_carbon_monoxide: number;
};

const POLLUTANTS: { key: keyof AirQuality; label: string }[] = [
  { key: 'us_aqi_pm2_5', label: 'PM2.5' },
  { key: 'us_aqi_pm10', label: 'PM10' },
  { key: 'us_aqi_ozone', label: 'Ozone' },
  { key: 'us_aqi_nitrogen_dioxide', label: 'Nitrogen dioxide' },
  { key: 'us_aqi_sulphur_dioxide', label: 'Sulphur dioxide' },
  { key: 'us_aqi_carbon_monoxide', label: 'Carbon monoxide' },
];

export async function fetchAirQuality(latitude: number, longitude: number): Promise<AirQuality> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: ['us_aqi', ...POLLUTANTS.map((p) => p.key)].join(','),
    timezone: 'auto',
  });
  const response = await fetch(`${BASE_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`Open-Meteo air quality error ${response.status}`);
  }
  const data: { current: AirQuality } = await response.json();
  return data.current;
}

// The pollutant with the highest sub-index is the one driving the AQI.
export function mainPollutant(air: AirQuality): string {
  let worst = POLLUTANTS[0];
  for (const pollutant of POLLUTANTS) {
    if ((air[pollutant.key] as number) > (air[worst.key] as number)) worst = pollutant;
  }
  return worst.label;
}

// US EPA categories.
export function aqiCategory(aqi: number): { label: string; advice: string } {
  if (aqi <= 50) return { label: 'Good', advice: 'Air quality is satisfactory.' };
  if (aqi <= 100) return { label: 'Moderate', advice: 'Acceptable; unusually sensitive people may be affected.' };
  if (aqi <= 150) return { label: 'Unhealthy for Sensitive Groups', advice: 'Sensitive groups should limit long outdoor effort.' };
  if (aqi <= 200) return { label: 'Unhealthy', advice: 'Everyone may begin to feel effects outdoors.' };
  if (aqi <= 300) return { label: 'Very Unhealthy', advice: 'Health alert: avoid long outdoor effort.' };
  return { label: 'Hazardous', advice: 'Emergency conditions: stay indoors.' };
}
