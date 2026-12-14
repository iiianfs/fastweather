import AppTabs from '@/components/app-tabs';

// The (tabs) group: Home and Explore (later Radar) with the tab bar.
// The parentheses mean the folder name isn't part of the URL: (tabs)/index.tsx is still "/".
export default function TabLayout() {
  return <AppTabs />;
}
