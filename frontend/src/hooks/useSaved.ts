import { useSyncExternalStore } from 'react';
import { getSaved, subscribeSaved } from '../utils/saved';

const NONE: ReadonlySet<string> = new Set();

/** Whether one film is saved; only re-renders when that changes. */
export const useIsSaved = (key: string): boolean =>
  useSyncExternalStore(subscribeSaved, () => getSaved().has(key));

/** All saved films, or (while not needed) an empty set that never causes a re-render. */
export const useSavedKeys = (needed: boolean): ReadonlySet<string> =>
  useSyncExternalStore(subscribeSaved, () => (needed ? getSaved() : NONE));
