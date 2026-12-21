import styled from '@emotion/styled'
import { css } from '@emotion/react'

/** The times, with the other-dates button above them. */
export const ScreeningsColumn = styled.div<{ $many: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.15rem;
  flex: 0 0 auto;

  @media (max-width: 480px) {
    ${props =>
      props.$many
        ? `
      order: 2;
      flex: 1 0 100%;
      flex-direction: row-reverse;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      > div { justify-content: flex-start; column-gap: 0.75rem; }
    `
        : ''}
  }
`

/** One time per line; with many, lines of up to four times. */
export const ScreeningsList = styled.div<{ $compact: boolean }>`
  display: flex;
  flex-flow: ${props => (props.$compact ? 'row wrap' : 'column')};
  align-items: ${props => (props.$compact ? 'center' : 'flex-end')};
  justify-content: flex-end;
  max-width: 11rem;
  column-gap: 0.55rem;
  row-gap: 0.15rem;

  @media (pointer: coarse) {
    column-gap: 0.2rem;
    row-gap: 0;
  }
  @media (max-width: 480px) {
    max-width: none;
  }
`

export const ScreeningItem = styled.div`
  display: inline-flex;
  gap: 0.28rem;
  align-items: center;
  font-size: 0.8rem;
  white-space: nowrap;
  color: var(--ink-soft);
`

const time = css`
  color: var(--ink);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
`

export const DateTime = styled.span`
  ${time}
`

export const TicketLink = styled.a`
  ${time}
  display: inline-flex;
  align-items: center;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  /* Faint at rest, so it shows that a time can be tapped. */
  text-decoration-color: rgba(26, 25, 22, 0.28);
  transition: text-decoration-color 0.15s ease;

  &:hover,
  &:focus-visible {
    color: var(--ink);
    text-decoration-color: currentColor;
  }

  @media (pointer: coarse) {
    justify-content: center;
    min-width: 2.75rem;
    min-height: 2.1rem;
    margin-block: -0.15rem;
  }
`

export const Venue = styled.span`
  color: var(--muted);
  font-size: 0.74rem;
  max-width: 6rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: 480px) {
    max-width: 4.5rem;
  }
`

export const DatesToggle = styled.button`
  appearance: none;
  border: none;
  background: transparent;
  padding: 0;
  color: var(--muted);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;

  &:hover,
  &[aria-expanded='true'] {
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  @media (pointer: coarse) {
    min-height: 1.75rem;
    margin-block: -0.3rem;
    padding-left: 0.75rem;
  }
`

/** A full-width row of the film's other dates. */
export const OtherDates = styled.ul`
  flex: 1 0 100%;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  column-gap: 1rem;
  row-gap: 0.1rem;
  margin-top: 0.35rem;
  font-size: 0.76rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;

  li {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 0.4rem;
    min-width: 0;
  }
  li > span {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    white-space: nowrap;
  }

  @media (pointer: coarse) {
    a {
      min-width: 0;
      padding: 0 0.15rem;
    }
  }
`
