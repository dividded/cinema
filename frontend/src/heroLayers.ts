// How the hero still is veiled behind the text, as plain numbers: BackgroundLayer.tsx turns
// them into CSS and heroContrast.test.ts computes the resulting text contrast from them, so
// the page and the test can't drift apart. Lengths are in px.

/** A gradient stop: distance from the top, and the opacity of the paper colour there. */
export type Stop = readonly [at: number, alpha: number]

export const HERO = { maxHeight: 730, viewportShare: 0.78 } as const

export const heroHeight = (viewportHeight: number): number =>
  Math.min(viewportHeight * HERO.viewportShare, HERO.maxHeight)

export const SATURATION = 0.92

/** Over the whole hero, as fractions of its height: light at the top, plain paper at the end. */
export const HAZE: readonly Stop[] = [
  [0, 0.3],
  [0.35, 0.42],
  [0.65, 0.72],
  [0.86, 0.95],
  [1, 1],
]

/** Behind the text column only, in px from the top. */
export const VEIL: readonly Stop[] = [
  [0, 0.15],
  [80, 0.39],
  [128, 0.52],
  [208, 0.69],
]

/** From this width the veil is a column with soft edges, leaving the still vivid beside it. */
export const VEIL_COLUMN = { minViewport: 900, halfWidth: 650, softEdge: 230 } as const

/** Soft edges of a zoomed-out still (fractions of its box), so it melts into the paper. */
export const IMAGE_FADE = { side: 0.14, bottomFrom: 0.62 } as const

/** Below this width the phone framing (mobilePosition, mobileScale) applies. */
export const MOBILE_MAX = 768

/** Screens that get the lighter -phone file; the preload in index.html uses it too. */
export const PHONE_MEDIA = `(max-width: ${MOBILE_MAX}px)`
