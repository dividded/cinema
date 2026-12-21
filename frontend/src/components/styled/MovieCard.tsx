import styled from '@emotion/styled'

interface MovieCardProps {
  isWeekend?: boolean;
  isMorningOnly?: boolean;
  isOldMovie?: boolean;
}

function rowAccent(props: MovieCardProps): string {
  if (props.isOldMovie === true) return 'var(--classic-line)'
  if (props.isWeekend === true) return 'var(--weekend)'
  if (props.isMorningOnly === true) return 'var(--morning)'
  return 'transparent'
}

export const MovieCard = styled.div<MovieCardProps>`
  position: relative;
  cursor: default;
  background: transparent;
  border: none;
  border-radius: 0;
  box-shadow: none;
  margin: 0;
  padding: 0.8rem 0.1rem 0.8rem 0.65rem;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 1rem;
  border-left: 2px solid ${rowAccent};

  &::after {
    content: '';
    position: absolute;
    left: 0.65rem;
    right: 22%;
    bottom: 0;
    height: 1px;
    background: rgba(20, 20, 20, 0.1);
    pointer-events: none;
  }

  &:hover {
    background: rgba(20, 20, 20, 0.015);
  }

  @media (max-width: 480px) {
    /* Other dates, then list badges, after the meta line and times. */
    > ul {
      order: 3;
    }
    > span {
      order: 4;
    }
  }

  @media (max-width: 768px) {
    gap: 0 0.65rem;
    padding: 0.8rem 0.05rem 0.8rem 0.6rem;

    &::after {
      right: 10%;
    }
  }

  &:last-child::after {
    display: none;
  }
`

export const MovieTitleText = styled('h2', {
  shouldForwardProp: (prop) => prop !== 'isOldMovie',
})<{ isOldMovie: boolean }>`
  font-size: 1.02rem;
  line-height: 1.35;
  color: ${props => (props.isOldMovie ? 'var(--classic-ink)' : 'var(--ink)')};
  margin: 0;
  font-weight: ${props => (props.isOldMovie ? 700 : 600)};
  letter-spacing: -0.01em;
  min-width: 0;

  a {
    display: block;
    color: inherit;
    font-weight: inherit;
    text-decoration: none;
  }
  a:hover {
    color: inherit;
  }
  a:hover > span:first-of-type {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.18em;
  }
  a:focus-visible {
    outline: 2px solid var(--ink);
    outline-offset: -2px;
  }

  @media (max-width: 768px) {
    font-size: 1.05rem;
  }

  @media (max-width: 480px) {
    flex: 1 1 0;
  }
`

/** Up to two lines. dir="auto" puts the ellipsis at the end of Hebrew text too. */
export const TitleMain = styled.span`
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  text-align: left;
`

export const OriginalTitle = styled('span', {
  shouldForwardProp: (prop) => prop !== 'isOldMovie',
})<{ isOldMovie?: boolean }>`
  display: block;
  font-size: 0.8rem;
  color: ${props => (props.isOldMovie === true ? 'var(--classic-ink)' : 'var(--muted)')};
  margin-top: 0.15rem;
  font-weight: 400;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

/** One line; a long director gives way before the runtime and subtitles do. */
export const MetaLine = styled.p`
  display: flex;
  margin-top: 0.1rem;
  font-size: 0.74rem;
  line-height: 1.4;
  color: var(--muted);
  white-space: pre;

  span.director,
  span.facts {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  span.director {
    flex: 0 100 auto;
    min-width: 2.5rem;
    text-align: left;
  }
  span.facts {
    flex: 0 1 auto;
  }

  /* On phones it gets the full width, under the row. */
  @media (max-width: 480px) {
    flex: 1 0 100%;
    min-width: 0;
    order: 1;
  }
`

export const MovieYear = styled('span', {
  shouldForwardProp: (prop) => prop !== 'isOldMovie' && prop !== 'isUnknown',
})<{ isOldMovie: boolean; isUnknown?: boolean }>`
  flex: 0 0 2.85rem;
  width: 2.85rem;
  margin-left: 0.35rem;
  text-align: right;
  font-family: 'DM Sans Variable', 'DM Sans', system-ui, sans-serif;
  font-size: 0.92rem;
  line-height: 1.2;
  color: ${props => {
    if (props.isUnknown === true) return 'var(--muted)'
    if (props.isOldMovie) return 'var(--classic)'
    return 'var(--ink-soft)'
  }};
  font-weight: ${props => (props.isOldMovie && props.isUnknown !== true ? 700 : 600)};
  letter-spacing: 0.01em;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  opacity: ${props => (props.isUnknown === true ? 0.65 : 1)};

  @media (max-width: 480px) {
    flex-basis: 2.4rem;
    width: 2.4rem;
    margin-left: 0;
  }
`

export const MovieTitleContainer = styled.div`
  display: block;
  /* Zero basis: a long title must shrink, never wrap the metadata onto its own line. */
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  text-align: start;

  /* Lets the meta line wrap below the title and the screenings. */
  @media (max-width: 480px) {
    display: contents;
  }
`

export const MovieMetadata = styled.div<{ $many: boolean }>`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.55rem;
  flex: 0 0 auto;
  direction: ltr;
  unicode-bidi: isolate;

  @media (max-width: 480px) {
    gap: 0.4rem;
  }

  /* Many times get their own row on phones instead of squeezing the title. */
  @media (max-width: 480px) {
    ${props => (props.$many ? 'display: contents;' : '')}
  }
`

/** A quiet outlined star, filled once saved. */
export const SaveButton = styled.button`
  appearance: none;
  background: transparent;
  border: none;
  width: 1.4rem;
  height: 1.4rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  flex-shrink: 0;
  color: var(--ink);
  opacity: 0.35;
  transition: opacity 0.15s ease;

  &[aria-pressed='true'] {
    opacity: 0.85;
  }
  &:hover,
  &:focus-visible {
    opacity: 1;
  }

  svg {
    width: 0.85rem;
    height: 0.85rem;
  }

  @media (pointer: coarse) {
    width: 2rem;
    height: 2.25rem;
    margin: 0 -0.3rem;
  }
`
