import { Movie, Screening } from '../models/Movie';

/** Movies collected so far, by title. Different films can share a title, hence the lists. */
export type MoviesByTitle = Map<string, Movie[]>;

const sameYear = (a: Movie, b: Movie): boolean => a.year === undefined || b.year === undefined || a.year === b.year;

const sameScreening = (a: Screening, b: Screening): boolean => a.dateTime === b.dateTime && a.venue === b.venue;

const defined = (value: object) => Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined));

/** Fills the fields `target` is missing from `source`. */
function fillMissing<T extends object>(target: T, source: T): void {
  Object.assign(target, defined(source), defined(target));
}

/**
 * Adds a movie, merging it into an entry with the same title unless their years differ.
 * The earlier entry's values win; the later one fills in what's missing.
 */
export function addMovie(movies: MoviesByTitle, movie: Movie): void {
  const sameTitle = movies.get(movie.title) ?? [];
  const candidates = sameTitle.filter(candidate => sameYear(candidate, movie));
  const existing =
    candidates.find(candidate => movie.siteUrl !== undefined && candidate.siteUrl === movie.siteUrl) ??
    candidates.find(candidate => candidate.screenings.some(a => movie.screenings.some(b => sameScreening(a, b)))) ??
    candidates[0];

  const target: Movie = existing ?? { ...movie, screenings: [] };
  if (existing) fillMissing(target, { ...movie, screenings: existing.screenings });
  else movies.set(movie.title, [...sameTitle, target]);

  for (const screening of movie.screenings) {
    const duplicate = target.screenings.find(s => sameScreening(s, screening));
    if (duplicate) fillMissing(duplicate, screening);
    else target.screenings.push({ ...screening });
  }
  target.screenings.sort((a, b) => a.dateTime.localeCompare(b.dateTime));
}

export const listMovies = (movies: MoviesByTitle): Movie[] => [...movies.values()].flat();
