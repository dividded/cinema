import { memo, useId, useState } from 'react';
import { FaRegStar, FaStar } from 'react-icons/fa';
import { Movie, Screening } from '../types/movie';
import {
  MovieCard as StyledMovieCard,
  MovieTitleContainer,
  MovieTitleText,
  TitleMain,
  OriginalTitle,
  MetaLine,
  MovieYear,
  MovieMetadata,
  SaveButton,
} from './styled/MovieCard';
import {
  ScreeningsColumn,
  ScreeningsList,
  ScreeningItem,
  DateTime,
  TicketLink,
  Venue,
  DatesToggle,
  OtherDates,
} from './styled/Screening';
import { ListHit } from '../lists/match';
import { ListBadges } from './ListBadges';
import { useIsSaved } from '../hooks/useSaved';
import { toggleSaved } from '../utils/saved';
import { filmKey, filmName, groupScreeningsByDate } from '../utils/movies';
import { dateOf, dayOfWeek, formatDayMonth, timeOf } from '../utils/dateTime';
import { movieFacts } from '../utils/meta';

const HOME_VENUE = 'Cinematheque TLV';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface MovieCardProps {
  cardKey: string;
  date: string;
  movie: Movie;
  isWeekend: boolean;
  isMorningOnly: boolean;
  /** Every upcoming screening of this film (absent on history pages). */
  filmScreenings?: readonly Screening[];
  linkTickets: boolean;
  listHits?: readonly ListHit[];
}

function MovieTitle({ movie, isOldMovie }: { movie: Movie; isOldMovie: boolean }) {
  const name = filmName(movie);
  const content = (
    <>
      <TitleMain dir="auto">{name}</TitleMain>
      {name !== movie.title && (
        <OriginalTitle isOldMovie={isOldMovie} dir="auto">
          {movie.title}
        </OriginalTitle>
      )}
    </>
  );
  return (
    <MovieTitleText isOldMovie={isOldMovie}>
      {movie.siteUrl !== undefined && movie.siteUrl !== '' ? (
        <a href={movie.siteUrl} target="_blank" rel="noopener">
          {content}
        </a>
      ) : (
        content
      )}
    </MovieTitleText>
  );
}

/** "director · 121 min · Hindi, Italian · English subs" on one line. */
function Facts({ movie }: { movie: Movie }) {
  const facts = movieFacts(movie);
  const director = movie.director?.trim() ?? '';
  if (director === '' && facts.length === 0) return null;
  return (
    <MetaLine>
      {director !== '' && (
        <span className="director" dir="auto">
          {director}
        </span>
      )}
      {facts.length > 0 && (
        <span className="facts">
          {facts.map((fact, i) => (
            <span key={fact}>
              {(i > 0 || director !== '') && ' · '}
              <bdi>{fact}</bdi>
            </span>
          ))}
        </span>
      )}
    </MetaLine>
  );
}

function Time({ screening, film, linkTickets }: { screening: Screening; film: string; linkTickets: boolean }) {
  const time = timeOf(screening.dateTime);
  const { ticketUrl } = screening;
  if (!linkTickets || ticketUrl === undefined || ticketUrl === '') return <DateTime>{time}</DateTime>;
  return (
    <TicketLink href={ticketUrl} target="_blank" rel="noopener" aria-label={`Book ${time}, ${film}`}>
      {time}
    </TicketLink>
  );
}

function VenueName({ venue }: { venue: string }) {
  if (venue === HOME_VENUE || venue === '') return null;
  return (
    <Venue title={venue}>
      <bdi>{venue}</bdi>
    </Venue>
  );
}

function SaveStar({ movie }: { movie: Movie }) {
  const key = filmKey(movie);
  const saved = useIsSaved(key);
  return (
    <SaveButton
      type="button"
      aria-pressed={saved}
      aria-label={`Save ${filmName(movie)}`}
      onClick={() => {
        toggleSaved(key);
      }}
    >
      {saved ? <FaStar aria-hidden="true" /> : <FaRegStar aria-hidden="true" />}
    </SaveButton>
  );
}

export const MovieCard = memo(function MovieCard({
  cardKey,
  date,
  movie,
  isWeekend,
  isMorningOnly,
  filmScreenings,
  linkTickets,
  listHits,
}: MovieCardProps) {
  const [open, setOpen] = useState(false);
  const datesId = useId();
  const isOldMovie = movie.year !== undefined && movie.year < 2020;
  const name = filmName(movie);
  const dates = groupScreeningsByDate(filmScreenings ?? []);
  const otherDates = dates.filter(([other]) => other !== date);
  // Times go side by side once a column would get tall (venue names need a line each).
  const many = movie.screenings.length > 2;
  const compact = many && movie.screenings.every((s) => s.venue === HOME_VENUE);

  return (
    <StyledMovieCard
      data-movie-key={cardKey}
      isWeekend={isWeekend}
      isMorningOnly={isMorningOnly}
      isOldMovie={isOldMovie}
    >
      <MovieTitleContainer>
        <MovieTitle movie={movie} isOldMovie={isOldMovie} />
        <Facts movie={movie} />
      </MovieTitleContainer>

      <MovieMetadata $many={many}>
        <ScreeningsColumn $many={many}>
          {otherDates.length > 0 && (
            <DatesToggle
              type="button"
              aria-expanded={open}
              aria-controls={open ? datesId : undefined}
              onClick={() => {
                setOpen((value) => !value);
              }}
            >
              {dates.length} dates
            </DatesToggle>
          )}
          <ScreeningsList $compact={compact}>
            {movie.screenings.map((screening, index) => (
              <ScreeningItem key={`${screening.dateTime}-${index}`}>
                <Time screening={screening} film={name} linkTickets={linkTickets} />
                <VenueName venue={screening.venue} />
              </ScreeningItem>
            ))}
          </ScreeningsList>
        </ScreeningsColumn>
        {movie.year === undefined ? (
          <MovieYear isOldMovie={false} isUnknown title="Year unknown">
            —
          </MovieYear>
        ) : (
          <MovieYear isOldMovie={isOldMovie}>{movie.year}</MovieYear>
        )}
        <SaveStar movie={movie} />
      </MovieMetadata>

      {open && otherDates.length > 0 && (
        <OtherDates id={datesId}>
          {otherDates.map(([other, screenings]) => (
            <li key={other}>
              <span>
                {WEEKDAYS[dayOfWeek(other)]} {formatDayMonth(other, other.slice(0, 4) !== date.slice(0, 4))}
              </span>
              {screenings.map((screening, index) => (
                <span key={`${screening.dateTime}-${index}`}>
                  <Time
                    screening={screening}
                    film={`${name}, ${formatDayMonth(dateOf(screening.dateTime))}`}
                    linkTickets={linkTickets}
                  />
                  <VenueName venue={screening.venue} />
                </span>
              ))}
            </li>
          ))}
        </OtherDates>
      )}
      {listHits && <ListBadges hits={listHits} />}
    </StyledMovieCard>
  );
});
