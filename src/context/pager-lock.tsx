import { createContext, useContext } from 'react';

// Home's city pages scroll sideways, and so does the hourly strip inside each page.
// On Android the outer list wins the swipe, so the strip would change city instead of scrolling.
// Inner carousels call lock() when a finger touches them and unlock() when it lifts;
// while locked, Home stops paging between cities.
type PagerLock = {
  lock: () => void;
  unlock: () => void;
};

export const PagerLockContext = createContext<PagerLock>({
  // Outside Home there's no pager: do nothing.
  lock: () => {},
  unlock: () => {},
});

export function usePagerLock(): PagerLock {
  return useContext(PagerLockContext);
}
