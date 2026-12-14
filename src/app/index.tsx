import { useIsFocused, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CityPage } from '@/components/weather/city-page';
import { Spacing } from '@/constants/theme';
import { useCities } from '@/context/cities-context';
import { PagerLockContext } from '@/context/pager-lock';
import { useWeather, type CityPage as CityPageData } from '@/context/weather-context';

const BAR_HEIGHT = 52;

// Home: one page per city, side by side. Swipe left/right to change city (like iOS).
// Page 0 is always My Location; then the saved cities in the order of the Cities list.
export default function HomeScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { width } = useWindowDimensions();
  const safeArea = useSafeAreaInsets();
  const { activePage, setActivePage, hydrated } = useCities();
  const { pages, location } = useWeather();

  const listRef = useRef<FlatList<CityPageData>>(null);
  // The page the list is showing right now, to tell our own swipes apart from changes
  // made elsewhere (tapping a city in the Cities list).
  const shownPageRef = useRef(activePage);

  // When the active page changes from outside (Cities list, new city from Search), jump there.
  useEffect(() => {
    if (!hydrated || activePage === shownPageRef.current) return;
    shownPageRef.current = activePage;
    listRef.current?.scrollToIndex({ index: activePage, animated: false });
  }, [activePage, hydrated]);

  // True while a finger is on an inner carousel (the hourly strip): city swiping pauses.
  const [pagingLocked, setPagingLocked] = useState(false);
  const pagerLock = { lock: () => setPagingLocked(true), unlock: () => setPagingLocked(false) };

  // After a swipe settles, the page under the screen becomes the active one.
  function onSwipeEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const page = Math.round(event.nativeEvent.contentOffset.x / width);
    if (page !== shownPageRef.current) {
      shownPageRef.current = page;
      setActivePage(page);
    }
  }

  if (!hydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* White status bar icons over the sky, only while Home is on top. */}
      {isFocused && <StatusBar style="light" />}

      <PagerLockContext value={pagerLock}>
      <FlatList
        ref={listRef}
        data={pages}
        scrollEnabled={!pagingLocked}
        keyExtractor={(page) => page.key}
        horizontal
        pagingEnabled // stops exactly on a page after each swipe
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={Math.min(activePage, pages.length - 1)}
        // Every page is one screen wide, so the list can jump to any page without measuring.
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        // Keep only the page on screen and its neighbours alive: each page loads its own forecast.
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        onMomentumScrollEnd={onSwipeEnd}
        renderItem={({ item }) => (
          <CityPage page={item} location={location} width={width} bottomBarHeight={BAR_HEIGHT} />
        )}
      />
      </PagerLockContext>

      {/* Bottom bar: radar on the left, one dot per page in the middle, the Cities list on the right. */}
      <View style={[styles.bar, { height: BAR_HEIGHT + safeArea.bottom, paddingBottom: safeArea.bottom }]}>
        <BarButton
          label="Open precipitation map"
          icon={{ ios: 'map', android: 'map', web: 'map' }}
          onPress={() => router.push('/radar')}
        />
        <View style={styles.dots} accessibilityLabel={`Page ${activePage + 1} of ${pages.length}`}>
          {pages.map((page, i) =>
            page.isMyLocation ? (
              // My Location gets a small arrow instead of a dot, like iOS.
              <SymbolView
                key={page.key}
                name={{ ios: 'location.fill', android: 'near_me', web: 'near_me' }}
                tintColor={i === activePage ? '#FFFFFF' : 'rgba(255, 255, 255, 0.45)'}
                size={11}
              />
            ) : (
              <View
                key={page.key}
                style={[styles.dot, { backgroundColor: i === activePage ? '#FFFFFF' : 'rgba(255, 255, 255, 0.45)' }]}
              />
            ),
          )}
        </View>
        <BarButton
          label="Cities"
          icon={{ ios: 'list.bullet', android: 'format_list_bulleted', web: 'format_list_bulleted' }}
          onPress={() => router.push('/cities')}
        />
      </View>
    </View>
  );
}

type SymbolName = React.ComponentProps<typeof SymbolView>['name'];

function BarButton({ label, icon, onPress }: { label: string; icon: SymbolName; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.barButton, pressed && styles.pressed]}>
      <SymbolView name={icon} tintColor="#FFFFFF" size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E2E58', // shows for an instant before the first page paints
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E2E58',
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
  },
  barButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  dots: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
});
