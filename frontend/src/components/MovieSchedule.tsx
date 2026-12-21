import { memo, useRef } from 'react';
import { FilterResult, movieCardKey } from '../filters/types';
import { useApplyScheduleVisibility } from '../hooks/useApplyScheduleVisibility';
import { ListHitsByFilm } from '../hooks/useListHits';
import { MovieIndex } from '../hooks/useMovieIndex';
import { formatDateHeader } from '../utils/dateTime';
import { DayGroup, isDateWeekend, filmKey, isMorningOnlyMovie, movieKey } from '../utils/movies';
import { MovieCard } from './MovieCard';
import { NoMoviesCard } from './NoMoviesCard';
import { DateHeader } from './styled/DateHeader';
import { DateSection, MovieList } from './styled/Layout';

interface DateSectionBlockProps {
  date: string;
  meta: FilterResult['dateMeta'][string] | undefined;
  movies: DayGroup['movies'] | undefined;
  isWeekend: boolean;
  screeningsByFilm: MovieIndex['screeningsByFilm'];
  listHits: ListHitsByFilm;
  today: string;
  /** Past days: no ticket links, and the year is always shown. */
  history?: boolean;
}

const dateSectionPropsAreEqual = (
  prev: DateSectionBlockProps,
  next: DateSectionBlockProps,
): boolean =>
  prev.date === next.date &&
  prev.isWeekend === next.isWeekend &&
  prev.movies === next.movies &&
  prev.screeningsByFilm === next.screeningsByFilm &&
  prev.today === next.today &&
  prev.history === next.history &&
  prev.listHits === next.listHits &&
  prev.meta?.hasAnyMovies === next.meta?.hasAnyMovies &&
  prev.meta?.hasVisibleMovies === next.meta?.hasVisibleMovies &&
  prev.meta?.isMorningOnly === next.meta?.isMorningOnly;

const DateSectionBlock = memo(function DateSectionBlock({
  date,
  meta,
  movies,
  isWeekend,
  screeningsByFilm,
  listHits,
  today,
  history = false,
}: DateSectionBlockProps) {
  const hasAnyMovies = meta?.hasAnyMovies ?? Boolean(movies?.length);
  const hasVisibleMovies = meta?.hasVisibleMovies ?? hasAnyMovies;
  const isMorningOnly =
    hasVisibleMovies && !isWeekend && (meta?.isMorningOnly ?? false);

  return (
    <DateSection data-date-section={date}>
      <DateHeader isWeekend={isWeekend} isMorningOnly={isMorningOnly}>
        {formatDateHeader(date, today, history)}
      </DateHeader>
      {hasAnyMovies ? (
        (movies ?? []).map((movie) => (
          <MovieCard
            key={movieCardKey(date, movie)}
            cardKey={movieCardKey(date, movie)}
            date={date}
            movie={movie}
            isWeekend={isWeekend}
            isMorningOnly={!isWeekend && isMorningOnlyMovie(movie)}
            filmScreenings={screeningsByFilm.get(filmKey(movie))}
            linkTickets={!history}
            listHits={listHits[movieKey(movie)]}
          />
        ))
      ) : (
        <NoMoviesCard isWeekend={isWeekend} />
      )}
    </DateSection>
  );
}, dateSectionPropsAreEqual);

interface MovieScheduleProps {
  index: MovieIndex;
  filterResult: FilterResult;
  listHits: ListHitsByFilm;
}

export { DateSectionBlock };

export const MovieSchedule = memo(function MovieSchedule({
  index,
  filterResult,
  listHits,
}: MovieScheduleProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const { moviesByDate, screeningsByFilm, visibleDates, today } = index;

  useApplyScheduleVisibility(listRef, filterResult);

  return (
    <MovieList ref={listRef}>
      {visibleDates.map((date) => (
        <DateSectionBlock
          key={date}
          date={date}
          meta={filterResult.dateMeta[date]}
          movies={moviesByDate[date]?.movies}
          isWeekend={isDateWeekend(date)}
          screeningsByFilm={screeningsByFilm}
          listHits={listHits}
          today={today}
        />
      ))}
    </MovieList>
  );
});
