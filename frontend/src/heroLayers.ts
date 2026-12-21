// How the hero still is veiled behind the text, as plain numbers: BackgroundLayer.tsx turns
// them into CSS and heroContrast.test.ts computes the resulting text contrast from them, so
// the page and the test can't drift apart. Lengths are in px.

/** A gradient stop: distance from the top, and the opacity of the paper colour there. */
export type Stop = readonly [at: number, alpha: number]

export const HERO = { maxHeight: 730, viewportShare: 0.78 } as const

/**
 * From `minViewport` there is room beside the text: the whole still is shown at the hero's height
 * (never stretched to the full width, which would crop faces and blur it), with its subject placed
 * beside the text. It runs to the edge of the screen, and melts into the paper on the text's side over
 * `fade` (a fraction of its width).
 */
export const WIDE = { minViewport: 1360, maxHeight: 900, fade: 0.4 } as const

export const heroHeight = (viewportWidth: number, viewportHeight: number): number =>
  Math.min(viewportHeight * HERO.viewportShare, viewportWidth >= WIDE.minViewport ? WIDE.maxHeight : HERO.maxHeight)

/** Over the whole hero, as fractions of its height: light at the top, plain paper at the end. */
export const HAZE: readonly Stop[] = [
  [0, 0.46],
  [0.35, 0.56],
  [0.65, 0.76],
  [0.86, 0.95],
  [1, 1],
]

/** Behind the text column only, in px from the top. */
export const VEIL: readonly Stop[] = [
  [0, 0],
  [80, 0.2],
  [128, 0.38],
  [208, 0.6],
]

/** The same on WIDE screens: lighter, as the text isn't over the still's subject there. */
export const WIDE_HAZE: readonly Stop[] = [
  [0, 0.12],
  [0.45, 0.2],
  [0.7, 0.45],
  [0.88, 0.85],
  [1, 1],
]
export const WIDE_VEIL: readonly Stop[] = [
  [0, 0.2],
  [80, 0.55],
  [128, 0.66],
  [208, 0.8],
]

/** From this width the veil is a column with very soft edges, so that it doesn't look like a spotlight. */
export const VEIL_COLUMN = { minViewport: 900, halfWidth: 770, softEdge: 350, wideHalfWidth: 660, wideSoftEdge: 240 } as const

/** Soft edges of a zoomed-out still (fractions of its box), so it melts into the paper. */
export const IMAGE_FADE = { side: 0.14, bottomFrom: 0.62 } as const

/** Below this width the phone framing (mobilePosition, mobileScale) applies. */
export const MOBILE_MAX = 768

/** Screens that get the lighter -phone file; the preload in index.html uses it too. */
export const PHONE_MEDIA = `(max-width: ${MOBILE_MAX}px)`
