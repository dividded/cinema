import styled from '@emotion/styled'
import { useState } from 'react'
import { HAZE, HERO, IMAGE_FADE, MOBILE_MAX, PHONE_MEDIA, Stop, VEIL, VEIL_COLUMN, WIDE, WIDE_HAZE, WIDE_VEIL } from '../heroLayers'
import { BackgroundLook } from '../backgrounds'
import { ResolvedBackground } from '../hooks/useRotatingBackground'

const Hero = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: min(${HERO.viewportShare * 100}vh, ${HERO.maxHeight}px);
  z-index: 0;
  overflow: hidden;

  @media (min-width: ${WIDE.minViewport}px) {
    height: min(${HERO.viewportShare * 100}vh, ${WIDE.maxHeight}px);
  }
  pointer-events: none;
  isolation: isolate;
  /* White, so that the tint makes it exactly paper wherever the still doesn't reach. */
  background: #fff;
`

/** Soft edges for a zoomed-out image, so it melts into the paper instead of ending in a line. */
const FADE_BOTTOM = `linear-gradient(to bottom, #000 ${IMAGE_FADE.bottomFrom * 100}%, transparent)`
const FADE_SIDES = `linear-gradient(to right, transparent, #000 ${IMAGE_FADE.side * 100}%, #000 ${(1 - IMAGE_FADE.side) * 100}%, transparent)`

function zoomStyles(scale: number, sides: boolean): string {
  if (scale >= 1) return 'width: 100%; height: 100%; margin-left: 0; mask-image: none; -webkit-mask-image: none;'
  const width = sides ? scale * 100 : 100
  const masks = sides ? `${FADE_SIDES}, ${FADE_BOTTOM}` : FADE_BOTTOM
  return `
    width: ${width}%;
    height: ${scale * 100}%;
    margin-left: ${(100 - width) / 2}%;
    -webkit-mask-image: ${masks};
    mask-image: ${masks};
    -webkit-mask-composite: source-in;
    mask-composite: intersect;
  `
}

/** Beside the text and never short of the screen's edge; see WIDE. */
function wideStyles({ focus, at }: BackgroundLook['wide']): string {
  const onLeft = at < 0.5
  const mask = `linear-gradient(to ${onLeft ? 'left' : 'right'}, transparent, #000 ${WIDE.fade * 100}%)`
  return `
    position: absolute;
    ${onLeft ? 'left' : 'right'}: 0;
    transform: translateX(${
      onLeft
        ? `min(0px, ${at * 100}vw - ${focus * 100}%)`
        : `max(0px, ${(at - 1) * 100}vw + ${(1 - focus) * 100}%)`
    });
    width: auto;
    max-width: none;
    height: 100%;
    margin-left: 0;
    -webkit-mask-image: ${mask};
    mask-image: ${mask};
  `
}

const Image = styled.img<{ $wide: BackgroundLook['wide']; $position: string; $mobilePosition: string; $scale: number; $mobileScale: number }>`
  display: block;
  ${(p) => zoomStyles(p.$scale, true)}
  object-fit: cover;
  object-position: ${(p) => p.$position};

  @media (max-width: ${MOBILE_MAX}px) {
    ${(p) => zoomStyles(p.$mobileScale, false)}
    object-position: ${(p) => p.$mobilePosition};
  }

  @media (min-width: ${WIDE.minViewport}px) {
    ${(p) => wideStyles(p.$wide)}
  }

  /* Only images that arrive after first paint fade in; cached ones show instantly. */
  &[data-pending] {
    opacity: 0;
  }
  &[data-fade] {
    transition: opacity 0.25s ease-out;
  }
`

/**
 * Keeps text readable over any still without hiding the still, in three layers:
 *   1. Tint turns the still's whites into paper, so no patch glows.
 *   2. Haze is light at the top, where there is no text, and ends in plain paper.
 *   3. Veil adds the rest only behind the text column; beside it the still stays vivid.
 * The strengths (heroLayers.ts) are the least that keep small text readable over the darkest
 * stills, which heroContrast.test.ts checks.
 */
const Tint = styled.div`
  position: absolute;
  inset: 0;
  background: var(--bg);
  mix-blend-mode: multiply;
`

const paperGradient = (stops: readonly Stop[], position: (at: number) => string): string =>
  `linear-gradient(180deg, ${stops.map(([at, alpha]) => `rgba(230, 227, 220, ${alpha}) ${position(at)}`).join(', ')})`

const Haze = styled.div`
  position: absolute;
  inset: 0;
  background: ${paperGradient(HAZE, (at) => `${at * 100}%`)};

  @media (min-width: ${WIDE.minViewport}px) {
    background: ${paperGradient(WIDE_HAZE, (at) => `${at * 100}%`)};
  }
`

// Eased, because a straight ramp shows as a line where it starts and ends.
const columnMask = (softEdge: number): string => `linear-gradient(to right, ${[
  [0, 0],
  [0.25, 0.1],
  [0.5, 0.4],
  [0.75, 0.8],
  [1, 1],
]
  .flatMap(([at = 0, alpha = 0], i, all) => {
    const [, mirrored = 0] = all[all.length - 1 - i] ?? []
    return [
      { at: `${at * softEdge}px`, alpha, order: i },
      { at: `calc(100% - ${(1 - at) * softEdge}px)`, alpha: mirrored, order: all.length + i },
    ]
  })
  .sort((a, b) => a.order - b.order)
  .map((stop) => `rgba(0, 0, 0, ${stop.alpha}) ${stop.at}`)
  .join(', ')})`

const Veil = styled.div`
  position: absolute;
  inset: 0;
  background: ${paperGradient(VEIL, (at) => `${at}px`)};

  @media (min-width: ${VEIL_COLUMN.minViewport}px) {
    left: calc(50% - ${VEIL_COLUMN.halfWidth}px);
    right: calc(50% - ${VEIL_COLUMN.halfWidth}px);
    -webkit-mask-image: ${columnMask(VEIL_COLUMN.softEdge)};
    mask-image: ${columnMask(VEIL_COLUMN.softEdge)};
  }

  @media (min-width: ${WIDE.minViewport}px) {
    background: ${paperGradient(WIDE_VEIL, (at) => `${at}px`)};
    left: calc(50% - ${VEIL_COLUMN.wideHalfWidth}px);
    right: calc(50% - ${VEIL_COLUMN.wideHalfWidth}px);
    -webkit-mask-image: ${columnMask(VEIL_COLUMN.wideSoftEdge)};
    mask-image: ${columnMask(VEIL_COLUMN.wideSoftEdge)};
  }
`

/** Top-of-page hero only — scrolls away with the page (not fixed). */
export function BackgroundLayer({ background }: { background: ResolvedBackground | null }) {
  if (!background) return null
  // Keyed by name so switching backgrounds (debug picker) restarts the fade-in.
  return <HeroImage key={background.name} background={background} />
}

function HeroImage({ background }: { background: ResolvedBackground }) {
  const [state, setState] = useState<'unknown' | 'pending' | 'loaded'>('unknown')
  const { look } = background
  const position = look.position ?? 'center top'

  return (
    <Hero aria-hidden="true">
      <picture>
        <source srcSet={background.phoneAvif} type="image/avif" media={PHONE_MEDIA} />
        <source srcSet={background.avif} type="image/avif" />
        <Image
          ref={(img) => {
            if (img && state === 'unknown') setState(img.complete ? 'loaded' : 'pending')
          }}
          src={background.webp}
          alt=""
          decoding="async"
          fetchPriority="high"
          onLoad={() => {
            setState('loaded')
          }}
          data-pending={state === 'pending' ? '' : undefined}
          data-fade={state !== 'unknown' ? '' : undefined}
          $wide={look.wide}
          $position={position}
          $mobilePosition={look.mobilePosition ?? position}
          $scale={look.scale ?? 1}
          $mobileScale={look.mobileScale ?? 1}
        />
      </picture>
      <Tint />
      <Haze />
      <Veil />
    </Hero>
  )
}
