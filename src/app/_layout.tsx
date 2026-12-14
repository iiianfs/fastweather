import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { PlaceProvider } from '@/context/place-context';
import { ThemePreferenceProvider } from '@/context/theme-preference';
import { WeatherProvider } from '@/context/weather-context';

SplashScreen.preventAutoHideAsync();

// Root layout: a Stack with three screens.
// - (tabs): the tab bar with Home and Radar, with no header of its own.
// - search, settings: slide up over the tabs as modals; closing goes back to where you were.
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
      <PlaceProvider>
        <WeatherProvider>
          <AnimatedSplashOverlay />
          {/* Search and Settings draw their own header on the sky (see SkyHeader). */}
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="search" options={{ presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
          </Stack>
        </WeatherProvider>
      </PlaceProvider>
    </ThemeProvider>
  );
}
