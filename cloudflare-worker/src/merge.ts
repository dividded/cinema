/** Pure functions for combining scraped movie lists. */
import type { Movie } from './index';

/** Different films can share a title: they are the same one only if their years don't disagree. */
const sameYear = (a: { year?: number }, b: { year?: number }) =>
  a.year === undefined || b.year === undefined || a.year === b.year;

/** The entry a movie belongs to among those sharing its title, preferring the same event page. */
export function findSame<T extends { year?: number; siteUrl?: string }>(sameTitle: T[], movie: Movie): T | undefined {
  const candidates = sameTitle.filter(candidate => sameYear(candidate, movie));
  return (
    candidates.find(candidate => movie.siteUrl !== undefined && candidate.siteUrl === movie.siteUrl) ?? candidates[0]
  );
}

const defined = (value: object) => Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined));

/**
 * Combines movies with the same title and compatible year into one entry holding all of
 * their screenings. Later entries fill in whatever the earlier one is missing.
 */
export function mergeMovies(movies: Movie[]): Movie[] {
  const byTitle = new Map<string, Movie[]>();
  for (const movie of movies) {
    const sameTitle = byTitle.get(movie.title) ?? [];
    let existing = findSame(sameTitle, movie);
    if (existing) {
      Object.assign(existing, defined(movie), defined(existing));
    } else {
      existing = { ...movie, screenings: [] };
      byTitle.set(movie.title, [...sameTitle, existing]);
    }
    for (const screening of movie.screenings) {
      const index = existing.screenings.findIndex(
        s => s.dateTime === screening.dateTime && s.venue === screening.venue,
      );
      const duplicate = existing.screenings[index];
      // Fills fields the stored screening lacks, such as ticketUrl.
      if (duplicate) existing.screenings[index] = { ...screening, ...duplicate };
      else existing.screenings.push(screening);
    }
  }
  const merged = [...byTitle.values()].flat();
  for (const movie of merged) movie.screenings.sort((a, b) => a.dateTime.localeCompare(b.dateTime));
  return merged;
}

/** The current wall-clock time in Israel as "YYYY-MM-DD HH:MM", comparable with a screening's dateTime. */
export function israelDateTime(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}`;
}

/**
 * The movies to store for a day. The source drops screenings once they are past, so the
 * stored ones that already happened are kept; future ones it no longer lists were cancelled.
 * @param now Israel time, as returned by israelDateTime.
 */
export function withPastScreenings(stored: Movie[], fetched: Movie[], now: string): Movie[] {
  const past = stored.flatMap(movie => {
    // "2026-01-01 9:00" must compare as 09:00.
    const screenings = movie.screenings.filter(s => s.dateTime.replace(/ (\d:)/, ' 0$1') <= now);
    return screenings.length > 0 ? [{ ...movie, screenings }] : [];
  });
  return mergeMovies([...fetched, ...past]);
}
