import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { describeCity, type City } from '@/api/geocoding';
import { SkyCard, SkyText, useSky } from '@/components/sky/sky';
import { SkyScreen } from '@/components/sky/sky-screen';
import { Spacing } from '@/constants/theme';
import { cityId, useCities } from '@/context/cities-context';
import { useCitySearch } from '@/hooks/use-city-search';

export default function SearchScreen() {
  return (
    <SkyScreen title="Search city">
      <SearchContent />
    </SkyScreen>
  );
}

// A separate component because useSky() only works *inside* the SkyScreen,
// where the sky colors are provided.
function SearchContent() {
  const router = useRouter();
  const sky = useSky();
  const insets = useSafeAreaInsets();
  const { addCity, setActivePage } = useCities();

  const [text, setText] = useState('');
  const search = useCitySearch(text);

  // Adds the city to the saved list (or finds it if it's already there) and shows its page.
  function pick(city: City) {
    addCity({
      id: cityId(city.latitude, city.longitude),
      latitude: city.latitude,
      longitude: city.longitude,
      name: [city.name, city.admin1 ?? city.country].filter(Boolean).join(', '),
    });
    // Close Search *and* the Cities list under it, straight back to Home.
    router.dismissTo('/');
  }

  // Not called "useMyLocation": names starting with "use" are reserved for hooks.
  function chooseMyLocation() {
    setActivePage(0);
    router.dismissTo('/');
  }

  return (
    <View style={styles.container}>
      <SkyCard style={styles.inputCard}>
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
          tintColor={sky.textSecondary}
          size={18}
        />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="City name, e.g. Guadalajara"
          placeholderTextColor={sky.textSecondary}
          selectionColor={sky.text}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          style={[styles.input, { color: sky.text }]}
        />
      </SkyCard>

      <Pressable
        onPress={chooseMyLocation}
        style={({ pressed }) => [styles.locationRow, pressed && styles.pressed]}>
        <SymbolView name={{ ios: 'location.fill', android: 'my_location', web: 'my_location' }} tintColor={sky.text} size={18} />
        <SkyText type="smallBold">Use my current location</SkyText>
      </Pressable>

      {search.status === 'loading' && <ActivityIndicator color={sky.text} style={styles.message} />}

      {search.status === 'error' && (
        <SkyText secondary style={styles.message}>
          Search failed: {search.message}
        </SkyText>
      )}

      {search.status === 'ready' &&
        (search.cities.length === 0 ? (
          <SkyText secondary style={styles.message}>
            No cities found for “{text.trim()}”
          </SkyText>
        ) : (
          <SkyCard style={styles.resultsCard}>
            <FlatList
              data={search.cities}
              keyExtractor={(city) => String(city.id)}
              // Without this, the first tap only closes the keyboard instead of picking the city.
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: insets.bottom }}
              ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: sky.cardBorder }]} />}
              renderItem={({ item }) => (
                <Pressable onPress={() => pick(item)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <SkyText>{item.name}</SkyText>
                  <SkyText type="small" secondary>
                    {describeCity(item)}
                  </SkyText>
                </Pressable>
              )}
            />
          </SkyCard>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: Spacing.two,
  },
  inputCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  input: {
    flex: 1,
    fontSize: 17,
    paddingVertical: Spacing.three,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.one,
  },
  resultsCard: {
    flexShrink: 1, // grow with the results, but never past the screen
    marginBottom: Spacing.three,
  },
  row: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.6,
  },
  message: {
    marginTop: Spacing.four,
    textAlign: 'center',
  },
});
