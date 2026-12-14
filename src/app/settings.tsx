import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';

import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { SkyScreen } from '@/components/sky/sky-screen';
import { Spacing } from '@/constants/theme';
import { useThemePreference, type ThemePreference } from '@/context/theme-preference';

const OPTIONS: { value: ThemePreference; label: string; hint: string }[] = [
  { value: 'system', label: 'System', hint: 'Follow the phone setting' },
  { value: 'light', label: 'Light', hint: 'Brighter skies' },
  { value: 'dark', label: 'Dark', hint: 'Deeper skies, easier on the eyes at night' },
];

export default function SettingsScreen() {
  return (
    <SkyScreen title="Settings">
      <SettingsContent />
    </SkyScreen>
  );
}

// Separate component: useSky() needs to run inside SkyScreen.
function SettingsContent() {
  const sky = useSky();
  const { preference, setPreference } = useThemePreference();

  return (
    <View style={styles.container}>
      <SkyText type="caption" secondary style={styles.sectionTitle}>
        APPEARANCE
      </SkyText>

      <SkyCard>
        {OPTIONS.map((option, i) => {
          const selected = option.value === preference;
          return (
            <Pressable
              key={option.value}
              onPress={() => setPreference(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.row,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: sky.cardBorder },
                pressed && styles.pressed,
              ]}>
              <View style={styles.rowText}>
                <SkyText>{option.label}</SkyText>
                <SkyText type="small" secondary>
                  {option.hint}
                </SkyText>
              </View>
              {selected && <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} tintColor={sky.text} size={20} />}
            </Pressable>
          );
        })}
      </SkyCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  sectionTitle: {
    marginLeft: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  rowText: {
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
