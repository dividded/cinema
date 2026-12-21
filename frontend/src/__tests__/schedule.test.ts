import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildMovieIndex } from '../hooks/useMovieIndex';
import type { Movie } from '../types/movie';
import { formatDateHeader, getNowInIsrael } from '../utils/dateTime';
import { staleLabel } from '../utils/format';
import { formatLanguages, movieFacts } from '../utils/meta';
import { parseSearch, stringifySearch } from '../utils/searchParams';

const movie = (title: string, ...dateTimes: string[]): Movie => ({
  title,
  screenings: dateTimes.map((dateTime) => ({ dateTime, venue: 'Cinematheque TLV' })),
});

describe('Israel time', () => {
  it('follows summer and winter time', () => {
    expect(getNowInIsrael(new Date('2026-12-21T22:30:00Z'))).toBe('2026-12-22 00:30');
    expect(getNowInIsrael(new Date('2027-07-01T12:00:00Z'))).toBe('2027-07-01 15:00');
  });

  it('labels date headers', () => {
    expect(formatDateHeader('2026-12-21', '2026-12-21')).toBe('Today · 21.12 | יום שני');
    expect(formatDateHeader('2026-12-22', '2026-12-21')).toBe('Tomorrow · 22.12 | יום שלישי');
    expect(formatDateHeader('2026-12-24', '2026-12-21')).toBe('24.12 | יום חמישי');
    expect(formatDateHeader('2027-01-01', '2026-12-21')).toBe('1.1.2027 | יום שישי');
    expect(formatDateHeader('2026-12-20', '2026-12-21', true)).toBe('20.12.2026 | יום ראשון');
  });
});

describe('upcoming schedule', () => {
  const dates = ['2026-10-09', '2026-10-10'];
  const movies = [movie('a', '2026-10-09 10:00', '2026-10-10 10:00')];

  it('drops today once everything on it has started', () => {
    const index = buildMovieIndex(movies, dates, { today: '2026-10-09', started: '2026-10-09 10:00' });
    expect(index.visibleDates).toEqual(['2026-10-10']);
    expect([...index.screeningsByFilm.values()][0]).toHaveLength(1);
  });

  it('keeps today while something is left', () => {
    const index = buildMovieIndex(movies, dates, { today: '2026-10-09', started: '' });
    expect(index.visibleDates).toEqual(dates);
  });
});

describe('card facts', () => {
  it('names up to two languages, falling back to the Hebrew', () => {
    expect(formatLanguages(['הינדי', 'איטלקית', 'צרפתית'])).toBe('Hindi, Italian +1');
    expect(formatLanguages(['קלינגונית'])).toBe('קלינגונית');
  });

  it('mentions subtitles only when they include English', () => {
    expect(movieFacts({ durationMinutes: 121, subtitles: ['עברית', 'אנגלית'] })).toEqual(['121 min', 'English subs']);
    expect(movieFacts({ subtitles: ['עברית'] })).toEqual([]);
  });

  it('reports data older than 36 hours', () => {
    const now = Date.parse('2026-12-21T12:00:00Z');
    expect(staleLabel('2026-12-20T01:00:00Z', now)).toBeNull();
    expect(staleLabel('2026-12-18T11:00:00Z', now)).toBe('Updated 3 days ago');
    expect(staleLabel(null, now)).toBeNull();
  });
});

describe('URL search params', () => {
  it('stays readable, with no JSON quoting', () => {
    expect(stringifySearch({ q: '2001', f: 'pre-2020,acclaimed', debugbg: undefined })).toBe('?q=2001&f=pre-2020,acclaimed');
    expect(parseSearch('?q=2001&f=pre-2020%2Cacclaimed')).toEqual({ q: '2001', f: 'pre-2020,acclaimed' });
    expect(stringifySearch({})).toBe('');
  });
});

describe('saved films', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('persists, and still works when storage is unavailable', async () => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
    const saved = await import('../utils/saved');
    saved.toggleSaved('film');
    expect(stored.get(saved.SAVED_STORAGE_KEY)).toBe('["film"]');

    vi.resetModules();
    vi.stubGlobal('localStorage', undefined);
    const offline = await import('../utils/saved');
    offline.toggleSaved('film');
    expect(offline.getSaved().has('film')).toBe(true);
    offline.toggleSaved('film');
    expect(offline.getSaved().size).toBe(0);
  });
});
