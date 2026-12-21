import { describe, expect, it } from 'vitest';
import { computeFilterResult } from '../filters/computeFilterResult';
import { parseFilterIds } from '../filters/registry';
import type { ListHit } from '../lists/match';
import type { Movie } from '../types/movie';
import { groupMoviesByDate } from '../utils/movies';

const movie = (title: string, year: number): Movie => ({
  title,
  year,
  screenings: [{ dateTime: '2026-10-15 20:00', venue: 'Cinematheque TLV' }],
});

const hit: ListHit = { list: 'tspdt-1000', rank: 3, film: { rank: 3, title: '2001', year: 1968, director: 'Stanley Kubrick' } };
const byDate = groupMoviesByDate([movie('2001', 1968), movie('Orphan', 2025), movie('Crash', 1996)]);
const context = { listHits: { '2001|1968': [hit] }, savedKeys: new Set(['title|Crash|1996']) };
const visible = (enabled: string[], searchQuery = '') =>
  [...computeFilterResult(byDate, { searchQuery, enabledFilterIds: new Set(enabled) }, context).visibleMovieKeys];

describe('schedule filters', () => {
  it('Acclaimed keeps only movies on a list', () => {
    expect(visible(['acclaimed'])).toEqual(['2026-10-15|2001|1968']);
  });

  it('combines filters and search', () => {
    expect(visible(['pre-2020']).sort()).toEqual(['2026-10-15|2001|1968', '2026-10-15|Crash|1996']);
    expect(visible(['pre-2020', 'acclaimed'], 'crash')).toEqual([]);
  });

  it('Saved keeps only saved films', () => {
    expect(visible(['saved'])).toEqual(['2026-10-15|Crash|1996']);
  });

  it('searches the director, ignoring case and surrounding spaces', () => {
    const days = groupMoviesByDate([{ ...movie('8½', 1963), director: 'Federico Fellini' }, movie('Crash', 1996)]);
    const state = { searchQuery: '  FELLINI ', enabledFilterIds: new Set<string>() };
    expect([...computeFilterResult(days, state, context).visibleMovieKeys]).toEqual(['2026-10-15|8½|1963']);
  });

  it('reads only known filter ids from the URL', () => {
    expect([...parseFilterIds('saved,nope,pre-2020')]).toEqual(['pre-2020', 'saved']);
    expect(parseFilterIds(undefined).size).toBe(0);
  });
});
