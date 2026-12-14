import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme-preference';

type ThemePreferenceValue = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemePreferenceContext = createContext<ThemePreferenceValue | null>(null);

// Appearance.setColorScheme overrides the color scheme for the whole app:
// every useColorScheme() (our screens, the tab bar, the map style) follows it.
// "unspecified" hands control back to the phone's own setting.
function apply(preference: ThemePreference) {
  Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
}

function isPreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  // On startup, read the saved choice from the phone's storage.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (isPreference(saved)) {
          setPreferenceState(saved);
          apply(saved);
        }
      })
      .catch(() => {
        // Storage unavailable: just follow the system.
      });
  }, []);

  function setPreference(next: ThemePreference) {
    setPreferenceState(next);
    apply(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {
      // Not saved: it still applies for this session.
    });
  }

  return <ThemePreferenceContext value={{ preference, setPreference }}>{children}</ThemePreferenceContext>;
}

export function useThemePreference(): ThemePreferenceValue {
  const value = useContext(ThemePreferenceContext);
  if (!value) {
    throw new Error('useThemePreference must be used inside <ThemePreferenceProvider>');
  }
  return value;
}
