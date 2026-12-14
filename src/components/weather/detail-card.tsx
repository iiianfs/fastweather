import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { Spacing } from '@/constants/theme';

type SymbolName = React.ComponentProps<typeof SymbolView>['name'];

type DetailCardProps = {
  icon: SymbolName;
  title: string; // "UV INDEX"
  value?: string; // "6"; left out when the picture shows the value itself (wind compass)
  label?: string; // "High", under the value
  footer?: string; // a sentence at the bottom
  children?: ReactNode; // an optional picture between the value and the footer (bar, compass…)
};

// One square tile of the details grid, like the iOS Weather app.
export function DetailCard({ icon, title, value, label, footer, children }: DetailCardProps) {
  const sky = useSky();
  return (
    <SkyCard style={styles.card}>
      <View style={styles.heading}>
        <SymbolView name={icon} tintColor={sky.textSecondary} size={14} />
        <SkyText type="caption" secondary>
          {title}
        </SkyText>
      </View>
      {value !== undefined && <SkyText type="subtitle">{value}</SkyText>}
      {label && <SkyText type="smallBold">{label}</SkyText>}
      <View style={styles.middle}>{children}</View>
      {footer && (
        <SkyText type="small" style={styles.footer}>
          {footer}
        </SkyText>
      )}
    </SkyCard>
  );
}

// Lays tiles out two per row. Takes them as an array so it can pair them up.
export function DetailGrid({ cards }: { cards: ReactNode[] }) {
  const rows: ReactNode[][] = [];
  for (let i = 0; i < cards.length; i += 2) rows.push(cards.slice(i, i + 2));
  return (
    <View style={styles.grid}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((card, c) => (
            <View key={c} style={styles.cell}>
              {card}
            </View>
          ))}
          {/* An odd last tile keeps its half width instead of stretching. */}
          {row.length === 1 && <View style={styles.cell} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  cell: {
    flex: 1,
  },
  card: {
    aspectRatio: 1, // square tiles
    padding: Spacing.three,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: Spacing.one,
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
  },
  footer: {
    lineHeight: 18,
  },
});
