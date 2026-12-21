import type { Plugin } from 'vite'
import { BACKGROUND_NAMES, BACKGROUND_ROTATE_MS, IMAGE_VERSION, seededUnit } from '../src/backgrounds'
import { PHONE_MEDIA } from '../src/heroLayers'

/** index.html marks where the script goes: early in <head>, before the stylesheet. */
const PLACEHOLDER = '<!-- background-preload -->'

/**
 * Inlines the background list and picker into index.html. The script picks this minute's
 * image and preloads it at high priority, in parallel with the JS bundle; the app reads the
 * pick from `window.__CINEMA_BACKGROUND__`.
 */
export function backgroundsPlugin(): Plugin {
  let base = '/'

  return {
    name: 'backgrounds',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml(html) {
      const names = BACKGROUND_NAMES
      const script = `(function () {
  var names = ${JSON.stringify(names)};
  if (!names.length) return;
  var seededUnit = ${seededUnit.toString()};
  // ?debugbg=<name> picks a background.
  var debug = /[?&]debugbg=([^&]*)/.exec(location.search);
  var wanted = debug && decodeURIComponent(debug[1]);
  var name = wanted && names.indexOf(wanted) >= 0
    ? wanted
    : names[Math.floor(seededUnit(Math.floor(Date.now() / ${BACKGROUND_ROTATE_MS})) * names.length)];
  window.__CINEMA_BACKGROUND__ = name;
  if (wanted && name !== wanted) return;
  var link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.type = 'image/avif';
  link.href = ${JSON.stringify(`${base}backgrounds/`)} + encodeURIComponent(name) + (matchMedia(${JSON.stringify(PHONE_MEDIA)}).matches ? '-phone.avif' : '.avif') + ${JSON.stringify(IMAGE_VERSION)};
  link.setAttribute('fetchpriority', 'high');
  document.head.appendChild(link);
})();`
      return html.replace(PLACEHOLDER, `<script>${script}</script>`)
    },
  }
}
