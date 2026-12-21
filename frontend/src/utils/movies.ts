import { titleKey } from '../lists/match';
import { Movie, Screening } from '../types/movie';
import { compareTimeStrings, dateOf, dayOfWeek, isBeforeEvening, sortableDateTime, timeOf } from './dateTime';

export interface DayGroup {
  movies: Movie[];
  isWeekend: boolean;
  isMorningOnly: boolean;
}

export type MoviesByDate = Partial<Record<string, DayGroup>>;

export const isDateWeekend = (date: string): boolean => {
  const day = dayOfWeek(date);
  return day === 5 || day === 6;
};

export const isMorningOnlyMovie = (movie: Movie): boolean =>
  movie.screenings.length > 0 &&
  movie.screenings.every((screening) => isBeforeEvening(timeOf(screening.dateTime)));

const earliestTime = (screenings: readonly Screening[]): string =>
  screenings.map((s) => timeOf(s.dateTime)).sort(compareTimeStrings)[0] ?? '';

/** One schedule listing: films with the same title but different years are different films. */
export const movieKey = (movie: Pick<Movie, 'title' | 'year'>): string => `${movie.title}|${String(movie.year ?? '')}`;

/** The name a film is shown by. */
export const filmName = (movie: Pick<Movie, 'title' | 'altName'>): string =>
  movie.altName !== undefined && movie.altName !== '' ? movie.altName : movie.title;

/**
 * Which film a schedule entry is. The cinematheque lists one film under several titles
 * (a regular screening, a lecture, a festival slot: "הנסיכה מונונוקי | סינמטוקיו" and
 * "אפטר בסינמטק | הנסיכה מונונוקי"), but they share the English title and year.
 */
export const filmKey = (movie: Pick<Movie, 'title' | 'altName' | 'year'>): string =>
  movie.altName !== undefined && movie.altName !== ''
    ? `${titleKey(movie.altName)}|${String(movie.year ?? '')}`
    : `title|${movieKey(movie)}`;

const compareScreenings = (a: Screening, b: Screening): number =>
  sortableDateTime(a.dateTime).localeCompare(sortableDateTime(b.dateTime));

export const groupMoviesByDate = (movies: readonly Movie[]): MoviesByDate => {
  const grouped: Record<string, DayGroup> = {};
  const byDateAndTitle = new Map<string, Movie>();

  for (const movie of movies) {
    for (const screening of movie.screenings) {
      const date = dateOf(screening.dateTime);
      const group = (grouped[date] ??= { movies: [], isWeekend: isDateWeekend(date), isMorningOnly: true });

      const key = `${date}|${movieKey(movie)}`;
      const existing = byDateAndTitle.get(key);
      if (existing) {
        existing.screenings.push(screening);
      } else {
        const entry = { ...movie, screenings: [screening] };
        byDateAndTitle.set(key, entry);
        group.movies.push(entry);
      }

      if (!isBeforeEvening(timeOf(screening.dateTime))) group.isMorningOnly = false;
    }
  }

  // Sort each movie's screenings, and the movies within each date by their earliest one
  for (const group of Object.values(grouped)) {
    for (const movie of group.movies) movie.screenings.sort(compareScreenings);
    group.movies.sort((a, b) => compareTimeStrings(earliestTime(a.screenings), earliestTime(b.screenings)));
  }
  return grouped;
};

/** All of each film's screenings, oldest first, by filmKey. */
export const getScreeningsByFilm = (movies: readonly Movie[]): ReadonlyMap<string, readonly Screening[]> => {
  const byFilm = new Map<string, Screening[]>();
  for (const movie of movies) {
    const key = filmKey(movie);
    const screenings = byFilm.get(key) ?? [];
    screenings.push(...movie.screenings);
    byFilm.set(key, screenings);
  }
  for (const screenings of byFilm.values()) screenings.sort(compareScreenings);
  return byFilm;
};

/** The same screenings, one list per date (in the order given). */
export const groupScreeningsByDate = (screenings: readonly Screening[]): [string, Screening[]][] => {
  const byDate = new Map<string, Screening[]>();
  for (const screening of screenings) {
    const date = dateOf(screening.dateTime);
    byDate.set(date, [...(byDate.get(date) ?? []), screening]);
  }
  return [...byDate];
};

/** The latest screening time that has started by now ("" if none has). */
export const latestStarted = (movies: readonly Movie[], now: string): string => {
  let latest = '';
  for (const movie of movies) {
    for (const screening of movie.screenings) {
      const start = sortableDateTime(screening.dateTime);
      if (start <= now && start > latest) latest = start;
    }
  }
  return latest;
};

/** Drops screenings that have started (at or before `started`) and films left with none. */
export const upcomingMovies = (movies: readonly Movie[], started: string): Movie[] =>
  movies.flatMap((movie) => {
    const screenings = movie.screenings.filter((s) => sortableDateTime(s.dateTime) > started);
    if (screenings.length === movie.screenings.length) return [movie];
    return screenings.length > 0 ? [{ ...movie, screenings }] : [];
  });
