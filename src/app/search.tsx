import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { describeCity, type City } from '@/api/geocoding';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useSelectedPlace } from '@/context/place-context';
import { useCitySearch } from '@/hooks/use-city-search';
import { useTheme } from '@/hooks/use-theme';

export default function SearchScreen() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { setSelectedPlace } = useSelectedPlace();

  const [text, setText] = useState('');
  const search = useCitySearch(text);

  function pick(city: City) {
    setSelectedPlace({
      latitude: city.latitude,
      longitude: city.longitude,
      name: [city.name, city.admin1 ?? city.country].filter(Boolean).join(', '),
    });
    router.back(); // close the modal; Home re-renders with the new place
  }

  // Not called "useMyLocation": names starting with "use" are reserved for hooks.
  function chooseMyLocation() {
    setSelectedPlace(null);
    router.back();
  }

  return (
    <ThemedView style={styles.container}>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="City name, e.g. Guadalajara"
        placeholderTextColor={theme.textSecondary}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
      />

      <Pressable
        onPress={chooseMyLocation}
        style={({ pressed }) => [styles.row, styles.locationRow, pressed && styles.pressed]}>
        <SymbolView
          name={{ ios: 'location.fill', android: 'my_location', web: 'my_location' }}
          tintColor="#3c87f7"
          size={18}
        />
        <ThemedText type="linkPrimary">Use my current location</ThemedText>
      </Pressable>

      {search.status === 'loading' && <ActivityIndicator style={styles.message} />}

      {search.status === 'error' && (
        <ThemedText themeColor="textSecondary" style={styles.message}>
          Search failed: {search.message}
        </ThemedText>
      )}

      {search.status === 'ready' && (
        <FlatList
          data={search.cities}
          keyExtractor={(city) => String(city.id)}
          // Without this, the first tap only closes the keyboard instead of picking the city.
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.four }}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.message}>
              No cities found for “{text.trim()}”
            </ThemedText>
          }
          renderItem={({ item }) => (
            <Pressable onPress={() => pick(item)} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
              <ThemedText>{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {describeCity(item)}
              </ThemedText>
            </Pressable>
          )}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  input: {
    fontSize: 17,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  row: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.one,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.6,
  },
  message: {
    marginTop: Spacing.four,
    textAlign: 'center',
  },
});
