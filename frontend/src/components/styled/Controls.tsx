import styled from '@emotion/styled'

/**
 * The same size and place on every page, so it stays put when switching tabs: last on wide
 * screens (the controls are right-aligned), first on phones (they are left-aligned).
 */
export const SearchContainer = styled.div`
  position: relative;
  flex: 0 0 auto;
  width: 9.5rem;

  @media (max-width: 768px) {
    order: -1;
    width: clamp(5.5rem, 100vw - 17rem, 9rem);
  }
`

export const SearchInput = styled.input`
  width: 100%;
  padding: 0.2rem 0 0.25rem;
  border: none;
  border-bottom: 1px solid rgba(26, 25, 22, 0.45);
  border-radius: 0;
  background: transparent;
  color: var(--ink);
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  transition: border-color 0.2s ease;

  &:focus {
    outline: none;
    border-bottom-color: rgba(26, 25, 22, 0.8);
  }

  &::placeholder {
    color: var(--ink-soft);
    opacity: 1;
    font-weight: 400;
    letter-spacing: 0.03em;
  }
`

export const FilterRow = styled.div`
  display: contents;
`

export const FilterToggle = styled.button<{ $active?: boolean }>`
  appearance: none;
  border: none;
  border-radius: 3px;
  /* The padding is cancelled by the margin, so the text sits where it always did and
     switching on only fills in the chip around it. */
  padding: 0.15rem 0.4rem 0.2rem;
  margin: 0 -0.4rem;
  cursor: pointer;
  flex: 0 0 auto;
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: ${props => (props.$active === true ? 700 : 600)};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${props => (props.$active === true ? 'var(--bg-elevated)' : 'var(--ink)')};
  background: ${props => (props.$active === true ? 'var(--ink)' : 'transparent')};
  box-shadow: inset 0 -1px 0 ${props => (props.$active === true ? 'var(--ink)' : 'rgba(26, 25, 22, 0.35)')};
  transition: color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease, transform 0.15s ease;
  
  &:hover {
    box-shadow: inset 0 -1px 0 var(--ink);
  }

  &:active {
    transform: translateY(1px);
  }

  &:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 3px;
  }
`
