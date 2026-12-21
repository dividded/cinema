import { useMemo } from 'react';
import { ListHit, MatchableMovie, matchMovie } from '../lists/match';
import { movieKey } from '../utils/movies';
import { useListIndex } from './useListIndex';

export type ListHitsByFilm = Readonly<Record<string, readonly ListHit[]>>;

const NONE: ListHitsByFilm = {};

/** The list badges for each movie, by movieKey (empty until the lists have loaded). */
export function useListHits(movies: readonly MatchableMovie[]): ListHitsByFilm {
  const index = useListIndex();
  return useMemo(() => {
    if (!index) return NONE;
    const hits: Record<string, ListHit[]> = {};
    for (const movie of movies) {
      const key = movieKey(movie);
      if (key in hits) continue;
      const found = matchMovie(index, movie);
      if (found.length) hits[key] = found;
    }
    return hits;
  }, [index, movies]);
}
