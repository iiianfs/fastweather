import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { CitiesProvider } from '@/context/cities-context';
import { ThemePreferenceProvider } from '@/context/theme-preference';
import { WeatherProvider } from '@/context/weather-context';

SplashScreen.preventAutoHideAsync();

// Root layout: one Stack, no tab bar (like the iOS Weather app).
// - index:    Home, the forecast on its sky.
// - radar:    full-screen radar map, opened from the map card on Home.
// - cities:   the saved cities list (opened from the list button on Home).
// - search, settings: slide up as modals.
// Every screen draws its own header, so the system header is off.
export default function RootLayout() {
  return (
    <ThemePreferenceProvider>
      <AppShell />
    </ThemePreferenceProvider>
  );
}

function AppShell() {
  // Follows the Settings choice: ThemePreferenceProvider overrides the app's color scheme.
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <CitiesProvider>
        <WeatherProvider>
          <AnimatedSplashOverlay />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="radar" options={{ presentation: 'fullScreenModal', animation: 'fade_from_bottom' }} />
            <Stack.Screen name="cities" options={{ presentation: 'modal' }} />
            <Stack.Screen name="search" options={{ presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
          </Stack>
        </WeatherProvider>
      </CitiesProvider>
    </ThemeProvider>
  );
}
