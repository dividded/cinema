import { useMemo } from 'react';
import { Movie, Screening } from '../types/movie';
import { dateOf } from '../utils/dateTime';
import {
  MoviesByDate,
  getScreeningsByFilm,
  groupMoviesByDate,
  upcomingMovies,
} from '../utils/movies';
import { ScheduleClock } from './useClock';

export interface MovieIndex {
  moviesByDate: MoviesByDate;
  screeningsByFilm: ReadonlyMap<string, readonly Screening[]>;
  visibleDates: string[];
  today: string;
}

// A day without movies is shown only as a short gap between days with screenings (e.g. a
// holiday closure). Longer or trailing empty stretches are almost always days the cinema
// hasn't published yet, and listing them as "no movies" is just noise.
const MAX_CLOSURE_DAYS = 1;

function datesToShow(dates: string[], moviesByDate: MoviesByDate): string[] {
  const shown: string[] = [];
  let emptyRun: string[] = [];

  for (const date of dates) {
    if ((moviesByDate[date]?.movies.length ?? 0) === 0) {
      emptyRun.push(date);
      continue;
    }
    if (emptyRun.length <= MAX_CLOSURE_DAYS) shown.push(...emptyRun);
    emptyRun = [];
    shown.push(date);
  }
  return shown;
}

/**
 * The upcoming part of the schedule.
 *
 * @param fetchedDates Dates the API has data for. Only these can be shown, so a day that
 * was never fetched doesn't appear as "no movies".
 */
export function buildMovieIndex(movies: readonly Movie[], fetchedDates: readonly string[], clock: ScheduleClock): MovieIndex {
  const { today, started } = clock;
  const upcoming = upcomingMovies(movies, started);
  const moviesByDate = groupMoviesByDate(upcoming);
  // Today disappears once everything that was on has started.
  const todayIsOver =
    moviesByDate[today] === undefined && movies.some((m) => m.screenings.some((s) => dateOf(s.dateTime) === today));
  const dates = fetchedDates.filter((date) => date >= today && !(date === today && todayIsOver));

  return {
    moviesByDate,
    screeningsByFilm: getScreeningsByFilm(upcoming),
    visibleDates: datesToShow(dates, moviesByDate),
    today,
  };
}

export const useMovieIndex = (movies: Movie[], fetchedDates: string[], clock: ScheduleClock): MovieIndex =>
  useMemo(() => buildMovieIndex(movies, fetchedDates, clock), [movies, fetchedDates, clock]);
