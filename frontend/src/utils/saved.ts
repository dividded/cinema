import { z } from 'zod';

// Saved films (by filmKey), kept in localStorage and shared between tabs. Without storage
// (private mode, blocked site data) they last until the page is closed.

export const SAVED_STORAGE_KEY = 'cinema:saved:v1';

const SavedSchema = z.array(z.string());
const listeners = new Set<() => void>();
let cache: ReadonlySet<string> | null = null;

function read(): ReadonlySet<string> {
  try {
    const parsed = SavedSchema.safeParse(JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) ?? '[]'));
    return new Set(parsed.success ? parsed.data : []);
  } catch {
    return new Set();
  }
}

export const getSaved = (): ReadonlySet<string> => (cache ??= read());

const notify = (): void => {
  for (const listener of listeners) listener();
};

export function toggleSaved(key: string): void {
  const next = new Set(getSaved());
  if (!next.delete(key)) next.add(key);
  cache = next;
  try {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    // Storage full or unavailable; the choice still holds for this page.
  }
  notify();
}

/** Another tab changed (or cleared) the storage. */
function onStorage(event: StorageEvent): void {
  if (event.key !== SAVED_STORAGE_KEY && event.key !== null) return;
  cache = null;
  notify();
}

export function subscribeSaved(listener: () => void): () => void {
  if (listeners.size === 0) {
    cache = null;
    window.addEventListener('storage', onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('storage', onStorage);
  };
}
