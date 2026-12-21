# Background images

One still (from the list in `src/backgrounds.ts`) is picked from a hash of the current **UTC minute**, once per page load, by an
inline script in `index.html` (see `scripts/backgroundsPlugin.ts`). That script also
preloads the image so it arrives together with the page.

Each background has three files: `<name>.avif` (up to 2560px wide), `<name>-phone.avif` (lighter, for
phones) and `<name>.webp` (for old browsers). A visitor downloads only one of them. Add one with:

```bash
yarn optimize-background path/to/still.jpg [name]
```

Start from the best original you have (2560px wide if it exists; TMDB's "original" size is good). Never
re-compress a file from this folder and never brighten a still: both make compression blocks visible.
Rebuild or restart the dev server afterwards.

Each image must also be listed in `src/backgrounds.ts` (with the film, director and year shown in the
credit at the bottom of the page, and its framing on wide screens and phones); a test checks that the
list and the files match.

## Checking a new one

```bash
yarn test heroContrast
```

This composites every still the way the page does, at five screen sizes, and fails if any text over it would be
hard to read, naming the still, the screen, the text and the spot. It takes a few seconds and needs no browser.
If it fails, reframe the still or pick a lighter one. The veil itself is in `src/heroLayers.ts`.

On laptops and wider, the whole still sits beside the text: `wide.focus` is where the face or subject is in the still
(0 = left edge, 1 = right edge) and `wide.at` is where that point goes on the screen (about 0.15 or 0.85).
When you replace a file, also change `IMAGE_VERSION`, so that browsers fetch the new one.

Framing is a matter of taste, so look at it with `?debugbg=<name>` on a wide screen and a phone: keep the whole
face or subject in view (a phone shows only about a third of the width; `mobileScale` below 1 shows more).
