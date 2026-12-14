import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { Alert, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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

const CARD_HEIGHT = 112;
const GAP = Spacing.three;
const ROW = CARD_HEIGHT + GAP; // every row is the same height, so a drag distance maps to a position

// The saved cities list, like the iOS Weather list: one card per city with its own sky.
// "Edit" shows a handle to drag cities into a new order, and a button to remove them.
export default function CitiesScreen() {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  return (
    <SkyScreen
      title="Weather"
      headerAction={
        <>
          <SkyHeaderButton
            label={editing ? 'Done' : 'Edit list'}
            icon={
              editing
                ? { ios: 'checkmark', android: 'check', web: 'check' }
                : { ios: 'pencil', android: 'edit', web: 'edit' }
            }
            onPress={() => setEditing((e) => !e)}
          />
          <SkyHeaderButton
            label="Settings"
            icon={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
            onPress={() => router.push('/settings')}
          />
        </>
      }>
      <CitiesContent editing={editing} />
    </SkyScreen>
  );
}

// While a card is being dragged: which saved city (index in `cities`) and how far the finger moved.
type Drag = { from: number; dy: number };

function CitiesContent({ editing }: { editing: boolean }) {
  const router = useRouter();
  const sky = useSky();
  const insets = useSafeAreaInsets();
  const { cities, setActivePage, removeCity, moveCity } = useCities();
  const { pages } = useWeather();
  const [drag, setDrag] = useState<Drag | null>(null);

  // Where a city dragged by dy pixels lands: one row = ROW pixels.
  function landing(from: number, dy: number): number {
    return Math.min(Math.max(from + Math.round(dy / ROW), 0), cities.length - 1);
  }
  const target = drag ? landing(drag.from, drag.dy) : null;

  // Finger lifted: move the city and stop dragging.
  // useCallback keeps it the same function while dragging (it only changes with the list),
  // so the handle's gesture isn't rebuilt in the middle of a drag.
  const count = cities.length;
  const drop = useCallback(
    (from: number, dy: number) => {
      moveCity(from, Math.min(Math.max(from + Math.round(dy / ROW), 0), count - 1));
      setDrag(null);
    },
    [moveCity, count],
  );

  // How far each card moves while dragging: the dragged one follows the finger,
  // the ones it passes over slide one row the other way to make room.
  function offsetFor(cityIndex: number): number {
    if (!drag || target === null) return 0;
    if (cityIndex === drag.from) return drag.dy;
    if (drag.from < target && cityIndex > drag.from && cityIndex <= target) return -ROW;
    if (drag.from > target && cityIndex >= target && cityIndex < drag.from) return ROW;
    return 0;
  }

  function open(index: number) {
    setActivePage(index);
    router.back(); // Home jumps to that city's page
  }

  function confirmRemove(page: CityPage) {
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

      {/* A plain ScrollView (the list is short): unlike FlatList, it lets the dragged card
          rise above its siblings with zIndex.
          It doesn't scroll at all in edit mode: on Android the native scroll view grabs any
          vertical swipe before JavaScript can stop it, which would steal the drag. */}
      <ScrollView
        scrollEnabled={!editing}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.four }]}>
        {pages.map((item, index) => {
          const cityIndex = index - 1; // page 0 is My Location, which can't move
          const movable = editing && !item.isMyLocation;
          const dragged = drag?.from === cityIndex;
          return (
            <View
              key={item.key}
              style={[
                styles.row,
                {
                  // One transform list: two separate `transform` styles would replace each other.
                  transform: [
                    { translateY: item.isMyLocation ? 0 : offsetFor(cityIndex) },
                    { scale: dragged ? 1.02 : 1 },
                  ],
                },
                dragged && styles.draggedRow,
              ]}>
              {movable && (
                <Pressable onPress={() => confirmRemove(item)} accessibilityLabel={`Remove ${item.place?.name ?? 'city'}`} hitSlop={8}>
                  <SymbolView
                    name={{ ios: 'minus.circle.fill', android: 'do_not_disturb_on', web: 'do_not_disturb_on' }}
                    tintColor="#FF453A"
                    size={24}
                  />
                </Pressable>
              )}
              <View style={styles.cardSlot}>
                <CityCard page={item} onPress={editing ? undefined : () => open(index)} />
              </View>
              {movable && (
                <DragHandle cityIndex={cityIndex} setDrag={setDrag} onDrop={drop} />
              )}
            </View>
          );
        })}
        {pages.length > 1 && !editing && (
          <SkyText type="small" secondary style={styles.hint}>
            Tap the pencil to reorder or remove cities.
          </SkyText>
        )}
      </ScrollView>
    </View>
  );
}

// The ≡ grip. Press and drag it up or down to move the card.
// PanResponder is React Native's built-in gesture system: it reports how far the finger moved (dy).
type DragHandleProps = {
  cityIndex: number;
  setDrag: (drag: Drag | null) => void; // a state setter: never changes
  onDrop: (from: number, dy: number) => void; // only changes when the list itself changes
};

function DragHandle({ cityIndex, setDrag, onDrop }: DragHandleProps) {
  // Every input here stays the same during a drag, so the gesture handler isn't replaced
  // halfway through (that would drop the gesture). The final distance comes from the gesture itself.
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false, // don't let anything else take over the drag
        onPanResponderGrant: () => setDrag({ from: cityIndex, dy: 0 }),
        onPanResponderMove: (_, gesture) => setDrag({ from: cityIndex, dy: gesture.dy }),
        onPanResponderRelease: (_, gesture) => onDrop(cityIndex, gesture.dy),
        onPanResponderTerminate: (_, gesture) => onDrop(cityIndex, gesture.dy),
      }),
    [cityIndex, setDrag, onDrop],
  );
  return (
    <View {...responder.panHandlers} style={styles.handle} accessibilityLabel="Drag to reorder" accessibilityRole="adjustable">
      <SymbolView name={{ ios: 'line.3.horizontal', android: 'drag_handle', web: 'drag_handle' }} tintColor="#FFFFFF" size={24} />
    </View>
  );
}

type CityCardProps = {
  page: CityPage;
  onPress?: () => void; // none while editing
};

// A card painted with the city's own sky: name, local time, conditions, temperature, high/low.
function CityCard({ page, onPress }: CityCardProps) {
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
      disabled={!onPress}
      accessibilityRole="button"
      style={({ pressed }) => pressed && styles.pressed}>
      <View style={[styles.card, { backgroundImage: sky.gradient }]}>
        <View style={styles.cardLeft}>
          <SkyLabel size={22} weight="600" numberOfLines={1}>
            {title}
          </SkyLabel>
          <SkyLabel size={13} secondary numberOfLines={1}>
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
    gap: GAP,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  draggedRow: {
    zIndex: 10, // above the cards it passes over
    opacity: 0.9,
  },
  cardSlot: {
    flex: 1,
  },
  handle: {
    width: 36,
    height: CARD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flexDirection: 'row',
    height: CARD_HEIGHT,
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
