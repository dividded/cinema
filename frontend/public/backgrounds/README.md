# Background images

One still (from the list in `src/backgrounds.ts`) is picked from a hash of the current **UTC minute**, once per page load, by an
inline script in `index.html` (see `scripts/backgroundsPlugin.ts`). That script also
preloads the image so it arrives together with the page.

Each background is a pair of files with the same name: `<name>.avif` (served to modern
browsers) and `<name>.webp` (fallback). Add one with:

```bash
yarn optimize-background path/to/still.jpg [name]
```

This resizes to 1600px wide and compresses heavily (typically 15–60 KB per file); the
images are shown faded, so the extra compression isn't visible. Rebuild or restart the
dev server afterwards.

Each image must also be listed in `src/backgrounds.ts` (with the film, director and year shown in the
credit at the bottom of the page, and its framing on wide screens and phones); a test checks that the
list and the files match.

## Checking a new one

```bash
yarn test heroContrast
```

This composites every still the way the page does, at five screen sizes, and fails if any text over it would be
hard to read, naming the still, the screen, the text and the spot. It takes a few seconds and needs no browser.
If it fails, raise the still's `exposure` or reframe it. The veil itself is in `src/heroLayers.ts`.

Framing is a matter of taste, so look at it with `?debugbg=<name>` on a wide screen and a phone: keep the whole
face or subject in view (a phone shows only about a third of the width; `mobileScale` below 1 shows more).
Raise `exposure` for dark stills, or the subject disappears behind the veil.
