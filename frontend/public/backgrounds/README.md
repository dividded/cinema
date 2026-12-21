# Background images

One still (from the list in `src/backgrounds.ts`) is picked from a hash of the current **UTC minute**, once per page load, by an
inline script in `index.html` (see `scripts/backgroundsPlugin.ts`). That script also
preloads the image so it arrives together with the page.

Each background is a pair of files with the same name: `<name>.avif` (served to modern
browsers) and `<name>.webp` (fallback). Add one with:

```bash
yarn optimize-background path/to/still.jpg [name] [brighten]
```

Start from the best original you have (1920px wide or more); never re-compress a file from this folder.
`brighten` lifts the shadows of a dark still (1.5 to 2.5) without blowing out its highlights. Brighten here, not
with a CSS filter: that magnifies the compression. Rebuild or restart the dev server afterwards.

Each image must also be listed in `src/backgrounds.ts` (with the film, director and year shown in the
credit at the bottom of the page, and its framing on wide screens and phones); a test checks that the
list and the files match.

## Checking a new one

```bash
yarn test heroContrast
```

This composites every still the way the page does, at five screen sizes, and fails if any text over it would be
hard to read, naming the still, the screen, the text and the spot. It takes a few seconds and needs no browser.
If it fails, optimize the still again with more `brighten`, or reframe it. The veil itself is in `src/heroLayers.ts`.

Framing is a matter of taste, so look at it with `?debugbg=<name>` on a wide screen and a phone: keep the whole
face or subject in view (a phone shows only about a third of the width; `mobileScale` below 1 shows more).
Brighten dark stills, or the subject disappears behind the veil.
