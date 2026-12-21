import styled from '@emotion/styled';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useDeferredValue, useMemo } from 'react';
import { Movie } from '../types/movie';
import { BrandTitle } from '../components/BrandTitle';
import { MovieSchedule } from '../components/MovieSchedule';
import { MainNav } from '../components/PageShell';
import {
  Header,
  HeaderControls,
  TitleBlock,
} from '../components/styled/Layout';
import {
  SearchContainer,
  SearchInput,
  FilterRow,
  FilterToggle,
} from '../components/styled/Controls';
import { ErrorMessage } from '../components/styled/Feedback';
import { LoadingMessage } from '../components/LoadingMessage';
import { NoMatches } from '../components/NoMatches';
import { computeFilterResult } from '../filters/computeFilterResult';
import { MOVIE_FILTERS, parseFilterIds, SAVED_FILTER_ID } from '../filters/registry';
import { MovieFilterState } from '../filters/types';
import { useMovieIndex } from '../hooks/useMovieIndex';
import { useListHits } from '../hooks/useListHits';
import { useListIndex } from '../hooks/useListIndex';
import { useSchedule } from '../hooks/useSchedule';
import { useClockValue, useScheduleClock } from '../hooks/useClock';
import { useSavedKeys } from '../hooks/useSaved';
import { useUrlQuery } from '../hooks/useUrlQuery';
import { staleLabel } from '../utils/format';
import { getSaved } from '../utils/saved';

const NO_MOVIES: Movie[] = [];
const NO_DATES: string[] = [];

const Stale = styled.p`
  position: relative;
  z-index: 1;
  max-width: 820px;
  margin: -0.75rem auto 1rem;
  padding: 0 1.25rem;
  font-size: 0.76rem;
  color: var(--muted);

  @media (max-width: 768px) {
    padding: 0 1rem;
  }
`;

export default function SchedulePage() {
  const { schedule, error, checked } = useSchedule();
  const [searchQuery, setSearchQuery] = useUrlQuery();
  const filterParam = useSearch({ from: '/', select: (search) => search.f });
  const enabledFilterIds = useMemo(() => parseFilterIds(filterParam), [filterParam]);
  const navigate = useNavigate();

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const movies = schedule?.movies ?? NO_MOVIES;
  const clock = useScheduleClock(movies);
  const movieIndex = useMovieIndex(movies, schedule?.dates ?? NO_DATES, clock);
  const listHits = useListHits(movies);
  const listsReady = useListIndex() !== null;
  const savedOnly = enabledFilterIds.has(SAVED_FILTER_ID);
  const savedKeys = useSavedKeys(savedOnly);
  const staleNote = useClockValue(() => (checked ? staleLabel(schedule?.updatedAt ?? null, Date.now()) : null));

  const filterState = useMemo<MovieFilterState>(
    () => ({
      searchQuery: deferredSearchQuery,
      enabledFilterIds,
    }),
    [deferredSearchQuery, enabledFilterIds],
  );

  const filterResult = useMemo(
    () => computeFilterResult(movieIndex.moviesByDate, filterState, { listHits, savedKeys }),
    [movieIndex.moviesByDate, filterState, listHits, savedKeys],
  );

  const filtering = deferredSearchQuery.trim() !== '' || enabledFilterIds.size > 0;

  const toggleFilter = (filterId: string) => {
    void navigate({
      to: '/',
      search: (prev) => {
        const next = new Set(parseFilterIds('f' in prev ? prev.f : undefined));
        if (!next.delete(filterId)) next.add(filterId);
        return { ...prev, f: next.size > 0 ? [...next].join(',') : undefined };
      },
      replace: true,
      resetScroll: false,
    });
  };

  const clear = () => {
    setSearchQuery('');
    void navigate({
      to: '/',
      search: (prev) => ({ ...prev, q: undefined, f: undefined }),
      replace: true,
      resetScroll: false,
    });
  };

  if (error) return <ErrorMessage>Failed to load movies. Please try again later.</ErrorMessage>;

  return (
    <>
      <Header>
        <TitleBlock>
          <BrandTitle />
          <MainNav />
        </TitleBlock>
        <HeaderControls>
          <FilterRow>
            {MOVIE_FILTERS.map((filter) => {
              const active = enabledFilterIds.has(filter.id)
              return (
                <FilterToggle
                  key={filter.id}
                  type="button"
                  $active={active}
                  aria-pressed={active}
                  onClick={() => { toggleFilter(filter.id); }}
                >
                  {filter.label}
                </FilterToggle>
              )
            })}
          </FilterRow>
          <SearchContainer>
            <SearchInput
              type="search"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); }}
              autoComplete="off"
              spellCheck={false}
            />
          </SearchContainer>
        </HeaderControls>
      </Header>
      {staleNote !== null && <Stale>{staleNote}</Stale>}
      {!schedule || (enabledFilterIds.has('acclaimed') && !listsReady) ? (
        <LoadingMessage compact />
      ) : filtering && filterResult.visibleMovieKeys.size === 0 ? (
        <NoMatches
          query={deferredSearchQuery}
          filters={MOVIE_FILTERS.filter((filter) => enabledFilterIds.has(filter.id)).map((filter) => filter.label)}
          message={savedOnly && getSaved().size === 0 ? 'No saved films yet' : undefined}
          onClear={clear}
        />
      ) : (
        <MovieSchedule index={movieIndex} filterResult={filterResult} listHits={listHits} />
      )}
    </>
  );
}
