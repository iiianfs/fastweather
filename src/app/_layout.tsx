import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { PlaceProvider } from '@/context/place-context';

SplashScreen.preventAutoHideAsync();

// Root layout: a Stack with two screens.
// - (tabs): the tab bar with Home and Explore, with no header of its own.
// - search: slides up over the tabs as a modal; closing it goes back to where you were.
export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <PlaceProvider>
        <AnimatedSplashOverlay />
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="search" options={{ presentation: 'modal', title: 'Search city' }} />
        </Stack>
      </PlaceProvider>
    </ThemeProvider>
  );
}
