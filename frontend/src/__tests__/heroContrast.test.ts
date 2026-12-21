// Is the text readable over every background? Composites each still exactly as the page does
// (framing, tint, haze, veil) and measures contrast against the real text colours.
// No browser and no timing involved, so a still that doesn't fit fails here in a second.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { BACKGROUND_NAMES, BACKGROUNDS, BackgroundName } from '../backgrounds';
import { HAZE, heroHeight, IMAGE_FADE, MOBILE_MAX, Stop, VEIL, VEIL_COLUMN, WIDE, WIDE_HAZE, WIDE_VEIL } from '../heroLayers';

type Rgb = readonly [number, number, number];

const root = path.join(import.meta.dirname, '..');
const css = fs.readFileSync(path.join(root, 'index.css'), 'utf8');

function cssColor(name: string): Rgb {
  const hex = new RegExp(`--${name}: #([0-9a-f]{6});`).exec(css)?.[1];
  if (hex === undefined) throw new Error(`--${name} is not a hex colour in index.css`);
  const at = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  return [at(0), at(2), at(4)];
}

const linear = (value: number): number => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const LINEAR = Float64Array.from({ length: 256 }, (_, value) => linear(value));
const luminance = (r: number, g: number, b: number): number =>
  0.2126 * (LINEAR[Math.round(r)] ?? 1) + 0.7152 * (LINEAR[Math.round(g)] ?? 1) + 0.0722 * (LINEAR[Math.round(b)] ?? 1);

/** Every second pixel in each direction is plenty for word-sized spots, and four times faster. */
const STEP = 2;

const clamp = (value: number, max = 1): number => Math.min(max, Math.max(0, value));

function alphaAt(stops: readonly Stop[], at: number): number {
  let previous = stops[0];
  if (!previous) return 0;
  for (const stop of stops) {
    if (stop[0] >= at) {
      const span = stop[0] - previous[0];
      return span === 0 ? stop[1] : previous[1] + ((stop[1] - previous[1]) * (at - previous[0])) / span;
    }
    previous = stop;
  }
  return previous[1];
}

/** "36% top" -> [0.36, 0] */
function fractions(position: string): [number, number] {
  const words: Record<string, number> = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
  const [x = 0.5, y = 0.5] = position.split(' ').map((part) => words[part] ?? parseFloat(part) / 100);
  return [x, y];
}

const PAPER = cssColor('bg');

/** Luminance of the hero behind the text column, in rows (one sample every STEP px). */
async function renderHero(name: BackgroundName, viewport: number, viewportHeight: number) {
  const { look } = BACKGROUNDS[name];
  const mobile = viewport <= MOBILE_MAX;
  const height = Math.round(heroHeight(viewport, viewportHeight));
  const wide = viewport >= WIDE.minViewport;
  const scale = wide ? 1 : ((mobile ? look.mobileScale : look.scale) ?? 1);
  const position = look.position ?? 'center top';
  const [px, py] = fractions(mobile ? (look.mobilePosition ?? position) : position);

  const file = sharp(path.join(root, '..', 'public', 'backgrounds', `${name}.webp`)).removeAlpha().toColourspace('srgb');
  const { width: w, height: h } = await file.metadata();
  const boxWidth = Math.round(wide ? (height * w) / h : mobile ? viewport : viewport * scale);
  const boxHeight = Math.round(height * scale);
  const onLeft = look.wide.at < 0.5;
  const beside = look.wide.at * viewport - look.wide.focus * boxWidth;
  const boxLeft = Math.round(
    wide ? (onLeft ? Math.min(0, beside) : Math.max(viewport - boxWidth, beside)) : (viewport - boxWidth) / 2,
  );
  const columnHalf = wide ? VEIL_COLUMN.wideHalfWidth : VEIL_COLUMN.halfWidth;
  const columnEdge = wide ? VEIL_COLUMN.wideSoftEdge : VEIL_COLUMN.softEdge;

  // object-fit: cover with object-position.
  const cover = Math.max(boxWidth / w, boxHeight / h);
  const width = Math.max(boxWidth, Math.round(w * cover));
  const fullHeight = Math.max(boxHeight, Math.round(h * cover));
  const { data } = await file
    .resize(width, fullHeight, { fit: 'fill' })
    .extract({
      left: Math.round((width - boxWidth) * px),
      top: Math.round((fullHeight - boxHeight) * py),
      width: boxWidth,
      height: boxHeight,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const columnWidth = Math.min(viewport, 820);
  const left = Math.round((viewport - columnWidth) / 2);
  const rows: Float64Array[] = [];

  for (let y = 0; y < height; y += STEP) {
    const row = new Float64Array(Math.floor(columnWidth / STEP));
    const haze = alphaAt(wide ? WIDE_HAZE : HAZE, y / height);
    const veil = alphaAt(wide ? WIDE_VEIL : VEIL, y);
    for (let i = 0; i < row.length; i++) {
      const x = left + i * STEP;
      const bx = x - boxLeft;
      const inside = y < boxHeight && bx >= 0 && bx < boxWidth;
      const at = (y * boxWidth + bx) * 3;

      const lit = (channel: number) => (inside ? (data[at + channel] ?? 0) : 255);
      const [r, g, b] = [lit(0), lit(1), lit(2)];

      // A zoomed-out still fades into the white base at its edges.
      let mask = 1;
      if (scale < 1) {
        mask = clamp((1 - y / boxHeight) / (1 - IMAGE_FADE.bottomFrom));
        if (!mobile) mask *= clamp(Math.min(bx, boxWidth - bx) / (boxWidth * IMAGE_FADE.side));
      }
      if (wide && inside) {
        mask = clamp((onLeft ? 1 - bx / boxWidth : bx / boxWidth) / WIDE.fade);
      }
      const edge = columnHalf - Math.abs(x - viewport / 2);
      const column = viewport >= VEIL_COLUMN.minViewport ? clamp(edge / columnEdge) : 1;

      const shown = (value: number, paper: number) => {
        const tinted = ((value * mask + 255 * (1 - mask)) * paper) / 255;
        const hazed = tinted + (paper - tinted) * haze;
        return hazed + (paper - hazed) * veil * column;
      };
      row[i] = luminance(shown(r, PAPER[0]), shown(g, PAPER[1]), shown(b, PAPER[2]));
    }
    rows.push(row);
  }
  return rows;
}

interface TextStyle {
  what: string;
  color: Rgb;
  /** WCAG AA: 4.5 for normal text, 3 for large text such as the title. */
  minimum: number;
  /** Where such text can be, in px from the top of the page. */
  from: number;
  to: number;
}

const HEADER_END = 190;
const TEXT: readonly TextStyle[] = [
  { what: 'title', color: cssColor('ink'), minimum: 3, from: 60, to: 125 },
  { what: 'links, filters, dates', color: cssColor('ink'), minimum: 4.5, from: 110, to: 250 },
  { what: 'search placeholder', color: cssColor('ink-soft'), minimum: 4.5, from: 125, to: HEADER_END },
  { what: 'small grey text', color: cssColor('muted'), minimum: 4.5, from: 240, to: 2000 },
  { what: 'gold (older film) text', color: cssColor('classic-ink'), minimum: 4.5, from: 260, to: 2000 },
];

// About the size of a short word, in samples (40 x 12 px).
const TILE = { width: 40 / STEP, height: 12 / STEP };

/** The darkest word-sized spot in a band (ignoring its darkest 2% of samples, as noise). */
function darkestSpot(rows: readonly Float64Array[], from: number, to: number): { value: number; x: number; y: number } {
  let worst = { value: Infinity, x: 0, y: 0 };
  const samples = new Float64Array(TILE.width * TILE.height);
  const end = Math.min(to / STEP, rows.length);
  for (let y = Math.ceil(from / STEP); y + TILE.height <= end; y += TILE.height) {
    for (let x = 0; x + TILE.width <= (rows[0]?.length ?? 0); x += TILE.width) {
      for (let line = 0; line < TILE.height; line++) {
        samples.set(rows[y + line]?.subarray(x, x + TILE.width) ?? [], line * TILE.width);
      }
      const value = samples.sort()[Math.floor(samples.length * 0.02)] ?? 0;
      if (value < worst.value) worst = { value, x: x * STEP, y: y * STEP };
    }
  }
  return worst;
}

const SCREENS = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1280, 800],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2520, 1250],
] as const;

describe('text over the backgrounds', () => {
  it.concurrent.each(BACKGROUND_NAMES)('is readable on %s', async (name) => {
    const problems: string[] = [];
    for (const [width, height] of SCREENS) {
      const rows = await renderHero(name, width, height);
      for (const { what, color, minimum, from, to } of TEXT) {
        const spot = darkestSpot(rows, from, to);
        const contrast = (spot.value + 0.05) / (luminance(...color) + 0.05);
        if (contrast < minimum) {
          problems.push(
            `${what}: ${contrast.toFixed(2)}:1 (needs ${minimum}) on a ${width}px screen, ` +
              `${spot.x}px into the text column, ${spot.y}px down`,
          );
        }
      }
    }
    expect(problems, `${name} is too dark behind text; reframe it in backgrounds.ts, or pick a lighter still`).toEqual([]);
  });
});
