import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { SkyHeaderButton, SkyScreen } from '@/components/sky/sky-screen';
import { skyPalette } from '@/constants/sky';
import { Spacing } from '@/constants/theme';
import { useCities } from '@/context/cities-context';
import { useWeather, type CityPage } from '@/context/weather-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useForecast } from '@/hooks/use-forecast';
import { formatHour, formatTemp } from '@/utils/format';
import { describeWeatherCode } from '@/utils/weather-codes';

// The saved cities list, like the iOS Weather list: one card per city with its own sky.
export default function CitiesScreen() {
  const router = useRouter();
  return (
    <SkyScreen
      title="Weather"
      headerAction={
        <SkyHeaderButton
          label="Settings"
          icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
          onPress={() => router.push('/settings')}
        />
      }>
      <CitiesContent />
    </SkyScreen>
  );
}

function CitiesContent() {
  const router = useRouter();
  const sky = useSky();
  const insets = useSafeAreaInsets();
  const { setActivePage, removeCity } = useCities();
  const { pages } = useWeather();

  function open(index: number) {
    setActivePage(index);
    router.back(); // Home jumps to that city's page
  }

  // Long-press a saved city to remove it. My Location can't be removed.
  function confirmRemove(page: CityPage) {
    if (page.isMyLocation) return;
    Alert.alert('Remove city?', page.place?.name ?? undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeCity(page.key) },
    ]);
  }

  return (
    <View style={styles.container}>
      {/* Looks like a search box; opens the real search screen. */}
      <Pressable onPress={() => router.push('/search')} accessibilityRole="search">
        <SkyCard style={styles.searchBox}>
          <SymbolView
            name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
            tintColor={sky.textSecondary}
            size={18}
          />
          <SkyText secondary>Search for a city</SkyText>
        </SkyCard>
      </Pressable>

      <FlatList
        data={pages}
        keyExtractor={(page) => page.key}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.four }]}
        ListFooterComponent={
          pages.length > 1 ? (
            <SkyText type="small" secondary style={styles.hint}>
              Long-press a city to remove it.
            </SkyText>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <CityCard page={item} onPress={() => open(index)} onLongPress={() => confirmRemove(item)} />
        )}
      />
    </View>
  );
}

type CityCardProps = {
  page: CityPage;
  onPress: () => void;
  onLongPress: () => void;
};

// A card painted with the city's own sky: name, local time, conditions, temperature, high/low.
function CityCard({ page, onPress, onLongPress }: CityCardProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  // Same cached request as the city's page on Home, so opening this list is nearly free.
  const { state } = useForecast(page.place?.latitude ?? null, page.place?.longitude ?? null);
  const forecast = state.status === 'ready' ? state.forecast : null;

  const sky = skyPalette(forecast?.current.weather_code ?? 0, forecast ? forecast.current.is_day === 1 : true, scheme);
  const title = page.isMyLocation ? 'My Location' : (page.place?.name?.split(',')[0] ?? 'City');
  const subtitle = page.isMyLocation ? (page.place?.name ?? '') : forecast ? formatHour(forecast.current.time) : '';

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityHint={page.isMyLocation ? undefined : 'Long-press to remove'}
      style={({ pressed }) => pressed && styles.pressed}>
      <View style={[styles.card, { backgroundImage: sky.gradient }]}>
        <View style={styles.cardLeft}>
          <SkyLabel size={22} weight="600">
            {title}
          </SkyLabel>
          <SkyLabel size={13} secondary>
            {subtitle}
          </SkyLabel>
          <View style={styles.spacer} />
          <SkyLabel size={13} secondary numberOfLines={1}>
            {forecast ? describeWeatherCode(forecast.current.weather_code) : ''}
          </SkyLabel>
        </View>
        <View style={styles.cardRight}>
          <SkyLabel size={44} weight="300">
            {forecast ? formatTemp(forecast.current.temperature_2m) : '--'}
          </SkyLabel>
          <View style={styles.spacer} />
          <SkyLabel size={13} secondary>
            {forecast
              ? `H:${formatTemp(forecast.daily.temperature_2m_max[0])} L:${formatTemp(forecast.daily.temperature_2m_min[0])}`
              : ''}
          </SkyLabel>
        </View>
      </View>
    </Pressable>
  );
}

// White text for the city cards. (SkyText reads the screen's sky; each card has its own.)
function SkyLabel({
  size,
  weight = '500',
  secondary = false,
  numberOfLines,
  children,
}: {
  size: number;
  weight?: '300' | '500' | '600';
  secondary?: boolean;
  numberOfLines?: number;
  children: React.ReactNode;
}) {
  return (
    <SkyText
      numberOfLines={numberOfLines}
      style={{
        fontSize: size,
        lineHeight: Math.round(size * 1.2),
        fontWeight: weight,
        color: secondary ? 'rgba(255, 255, 255, 0.8)' : '#FFFFFF',
      }}>
      {children}
    </SkyText>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: Spacing.three,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  list: {
    gap: Spacing.three,
  },
  card: {
    flexDirection: 'row',
    height: 112,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cardLeft: {
    flex: 1,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  spacer: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
  hint: {
    textAlign: 'center',
    marginTop: Spacing.two,
  },
});
