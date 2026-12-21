import { describe, expect, it } from 'vitest';
import { cutoffTie, latestEditions, LIST_INFO, ListFilmSchema, type ListFilm, type ListId } from '../lists/catalog';
import { LIST_IDS } from '../lists/ids';

const ranked = (ranks: number[]): ListFilm[] => ranks.map((rank) => ({ rank, title: `#${rank}`, year: 2000, director: 'x' }));

describe('cutoffTie', () => {
  it('is null when the list fits', () => {
    expect(cutoffTie(ranked([1, 2, 3]), 3)).toBeNull();
    expect(cutoffTie(ranked([1, 2, 3, 4]), 4)).toBeNull();
  });

  it('finds the tie that straddles the cut-off', () => {
    // Five films share #3, so a top 4 would have to pick two of them.
    expect(cutoffTie(ranked([1, 2, 3, 3, 3, 3, 3]), 4)).toEqual({ start: 2, rank: 3 });
  });

  it('matches the real directors poll: 223 ranked films, then 99 tied at #224', async () => {
    const films = ListFilmSchema.array().parse((await import('../data/lists/ss-directors-2012.json')).default);
    const tie = cutoffTie(films, 250);
    expect(tie).toEqual({ start: 223, rank: 224 });
    expect(films.length - (tie?.start ?? 0)).toBe(99);
  });

  it('never splits a list that is exactly its nominal size', async () => {
    const films = ListFilmSchema.array().parse((await import('../data/lists/tspdt-1000.json')).default);
    expect(films).toHaveLength(1000);
    expect(cutoffTie(films, 1000)).toBeNull();
  });
});

describe('the 2022 Sight & Sound datasets', () => {
  it.each([
    ['ss-directors-2022', 104, 100, { start: 92, rank: 93 }],
    ['ss-critics-2022', 264, 250, { start: 242, rank: 243 }],
  ] as const)('%s has %i films, published ranks and unique IMDb ids', async (id, count, size, tie) => {
    const films = await LIST_INFO[id].load();
    expect(films).toHaveLength(count);
    // Competition ranking in order: a film shares the previous rank or takes its own position.
    films.forEach((film, i) => {
      expect([films[i - 1]?.rank, i + 1]).toContain(film.rank);
    });
    const ids = films.map((film) => film.imdb);
    expect(ids).not.toContain(undefined);
    expect(new Set(ids).size).toBe(count);
    expect(LIST_INFO[id].size).toBe(size);
    expect(cutoffTie(films, size)).toEqual(tie);
  });
});

describe('latestEditions', () => {
  const lists = (...ids: ListId[]) => latestEditions(ids.map((list) => ({ list }))).map((hit) => hit.list);

  it('keeps one badge per poll, preferring 2022', () => {
    expect(lists(...LIST_IDS)).toEqual(['ss-directors-2022', 'ss-critics-2022', 'tspdt-1000']);
  });

  it('falls back to 2012 per poll', () => {
    expect(lists('ss-directors-2012', 'ss-critics-2022', 'ss-critics-2012')).toEqual(['ss-directors-2012', 'ss-critics-2022']);
    expect(lists('ss-critics-2012', 'tspdt-1000')).toEqual(['ss-critics-2012', 'tspdt-1000']);
  });
});
