import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyBackground, SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { Spacing } from '@/constants/theme';
import { useCurrentSky } from '@/context/weather-context';

type Props = {
  title: string;
  children: ReactNode;
};

// A modal screen (Search, Settings) painted with the same sky as Home,
// so opening it feels like a continuation instead of a jump to plain white/black.
export function SkyScreen({ title, children }: Props) {
  const { code, isDay } = useCurrentSky();
  return (
    <SkyBackground code={code} isDay={isDay}>
      <StatusBar style="light" />
      <SkyHeader title={title} />
      <View style={styles.body}>{children}</View>
    </SkyBackground>
  );
}

// Title plus a round close button, drawn on the sky instead of the system header bar.
function SkyHeader({ title }: { title: string }) {
  const router = useRouter();
  const sky = useSky();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + Spacing.two }]}>
      <SkyText type="subtitle" style={styles.title} accessibilityRole="header">
        {title}
      </SkyText>
      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Close"
        hitSlop={8}
        style={({ pressed }) => pressed && styles.pressed}>
        <SkyCard style={styles.closeButton}>
          <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} tintColor={sky.text} size={18} />
        </SkyCard>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  title: {
    flex: 1,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.three,
  },
});
