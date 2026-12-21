import type { ListHitsByFilm } from '../hooks/useListHits';
import { Movie } from '../types/movie';
import { movieKey } from '../utils/movies';

/** What filters can look at besides the movie itself. */
export interface FilterContext {
  /** The lists each movie is on, by movieKey (empty until the lists have loaded). */
  listHits: ListHitsByFilm;
  /** filmKeys of the saved films (may be left empty while the Saved filter is off). */
  savedKeys: ReadonlySet<string>;
}

export type MoviePredicate = (movie: Movie, context: FilterContext) => boolean;

export interface FilterDefinition {
  id: string;
  label: string;
  predicate: MoviePredicate;
}

export interface MovieFilterState {
  searchQuery: string;
  enabledFilterIds: ReadonlySet<string>;
}

export interface DateFilterMeta {
  hasVisibleMovies: boolean;
  hasAnyMovies: boolean;
  isMorningOnly: boolean;
}

export interface FilterResult {
  visibleMovieKeys: ReadonlySet<string>;
  dateMeta: Readonly<Record<string, DateFilterMeta>>;
}

export const movieCardKey = (date: string, movie: Pick<Movie, 'title' | 'year'>): string =>
  `${date}|${movieKey(movie)}`;
