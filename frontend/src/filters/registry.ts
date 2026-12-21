import { filmKey, movieKey } from '../utils/movies';
import { FilterDefinition } from './types';

export const SAVED_FILTER_ID = 'saved';

/** The known filter ids in a comma-separated URL value. */
export const parseFilterIds = (value: string | undefined): ReadonlySet<string> => {
  const ids = new Set(value?.split(','));
  return new Set(MOVIE_FILTERS.map((filter) => filter.id).filter((id) => ids.has(id)));
};

export const MOVIE_FILTERS: FilterDefinition[] = [
  {
    id: 'pre-2020',
    label: 'Pre-2020',
    predicate: (movie) => movie.year !== undefined && movie.year < 2020,
  },
  {
    // On any of the film lists (Sight & Sound 2012, TSPDT 1000).
    id: 'acclaimed',
    label: 'Acclaimed',
    predicate: (movie, { listHits }) => (listHits[movieKey(movie)]?.length ?? 0) > 0,
  },
  {
    id: SAVED_FILTER_ID,
    label: 'Saved',
    predicate: (movie, { savedKeys }) => savedKeys.has(filmKey(movie)),
  },
];
