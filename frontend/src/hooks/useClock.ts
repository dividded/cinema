import { useMemo, useSyncExternalStore } from 'react';
import { Movie } from '../types/movie';
import { dateOf, getNowInIsrael } from '../utils/dateTime';
import { latestStarted } from '../utils/movies';

/** Calls back at the start of every minute and when the tab becomes visible again. */
function subscribeClock(onTick: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(() => {
      schedule();
      onTick();
    }, 60_000 - (Date.now() % 60_000) + 50);
  };
  const onVisibility = () => {
    if (document.visibilityState === 'visible') onTick();
  };
  schedule();
  document.addEventListener('visibilitychange', onVisibility);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}

/** A value derived from the time; re-renders only when the value changes. */
export const useClockValue = <T extends string | null>(read: () => T): T =>
  useSyncExternalStore(subscribeClock, read);

export interface ScheduleClock {
  /** Today in Israel, YYYY-MM-DD. */
  today: string;
  /** The latest screening that has started; everything up to it is hidden. */
  started: string;
}

/** Changes only at midnight and when a screening starts. */
export function useScheduleClock(movies: readonly Movie[]): ScheduleClock {
  const value = useClockValue(() => {
    const now = getNowInIsrael();
    return `${dateOf(now)}|${latestStarted(movies, now)}`;
  });
  return useMemo(() => {
    const [today = '', started = ''] = value.split('|');
    return { today, started };
  }, [value]);
}
