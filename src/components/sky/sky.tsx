import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, Text, View, type TextProps, type ViewProps } from 'react-native';

import { skyPalette, type SkyPalette } from '@/constants/sky';
import { Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Components for screens drawn over a sky gradient (Home).
// They read their colors from the sky instead of the light/dark theme,
// because text on a colored sky must stay white in both themes.

const SkyContext = createContext<SkyPalette | null>(null);

export function useSky(): SkyPalette {
  const sky = useContext(SkyContext);
  if (!sky) throw new Error('useSky must be used inside <SkyBackground>');
  return sky;
}

type SkyBackgroundProps = {
  code: number;
  isDay: boolean;
  children: ReactNode;
};

// Full-screen gradient. React Native draws CSS gradients natively with `backgroundImage`,
// so no extra library is needed.
export function SkyBackground({ code, isDay, children }: SkyBackgroundProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const sky = skyPalette(code, isDay, scheme);
  return (
    <SkyContext value={sky}>
      <View style={[styles.background, { backgroundImage: sky.gradient }]}>{children}</View>
    </SkyContext>
  );
}

// Same text sizes as the template's ThemedText, colored for the sky.
type SkyTextProps = TextProps & {
  type?: 'default' | 'small' | 'smallBold' | 'subtitle' | 'huge' | 'caption';
  secondary?: boolean;
};

export function SkyText({ style, type = 'default', secondary = false, ...rest }: SkyTextProps) {
  const sky = useSky();
  return <Text style={[{ color: secondary ? sky.textSecondary : sky.text }, textStyles[type], style]} {...rest} />;
}

// A translucent rounded panel: the sky shows through it.
export function SkyCard({ style, ...rest }: ViewProps) {
  const sky = useSky();
  return <View style={[styles.card, { backgroundColor: sky.card, borderColor: sky.cardBorder }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  card: {
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});

const textStyles = StyleSheet.create({
  default: { fontSize: 16, lineHeight: 24, fontWeight: 500 },
  small: { fontSize: 14, lineHeight: 20, fontWeight: 500 },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: 700 },
  subtitle: { fontSize: 30, lineHeight: 38, fontWeight: 500 },
  // The big temperature: thin and large, like a weather app headline.
  huge: { fontSize: 96, lineHeight: 104, fontWeight: 200 },
  // Small uppercase section headings ("NEXT 24 HOURS").
  caption: { fontSize: 12, lineHeight: 16, fontWeight: 600, letterSpacing: 0.6 },
});
