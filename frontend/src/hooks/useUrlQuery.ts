import { useNavigate, useRouter } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';

const readQuery = (search: string): string => new URLSearchParams(search).get('q') ?? '';

/**
 * The search text, mirrored to ?q=. The input's own state is the source while typing (so it
 * never lags or loses characters); the URL is only read back after a real navigation.
 */
export function useUrlQuery(): [string, (query: string) => void] {
  const router = useRouter();
  const navigate = useNavigate();
  const [query, setQuery] = useState(() => readQuery(router.history.location.search));

  useEffect(
    () =>
      router.history.subscribe(({ location, action }) => {
        // Our own updates replace the entry; back, forward and links do not.
        if (action.type !== 'REPLACE') setQuery(readQuery(location.search));
      }),
    [router],
  );

  const update = useCallback(
    (next: string) => {
      setQuery(next);
      void navigate({
        to: '.',
        search: (prev) => ({ ...prev, q: next === '' ? undefined : next }),
        replace: true,
        resetScroll: false,
      });
    },
    [navigate],
  );

  return [query, update];
}
