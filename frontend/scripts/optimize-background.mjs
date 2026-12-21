// Usage: yarn optimize-background path/to/still.jpg [name] [brighten]
// Writes public/backgrounds/<name>.avif and .webp, up to 1920px wide.
//
// `brighten` (default 1, dark stills 1.5-2.5) lifts the shadows so the subject shows through the
// veil behind the text. It is done here, on the full-quality still, because brightening the
// compressed file in the browser magnifies its compression blocks. Always start from the best
// original: never re-compress a file from public/backgrounds.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const MAX_WIDTH = 1920

const [source, name = path.parse(source ?? '').name, brighten = '1'] = process.argv.slice(2)
const gain = Number(brighten)
if (!source || !(gain >= 1)) {
  console.error('Usage: yarn optimize-background <image> [name] [brighten >= 1]')
  process.exit(1)
}

/** Multiplies the shadows by `gain` and eases off towards white, so highlights never clip. */
const curve = (value) => 1 - (1 - value) ** gain

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'backgrounds')
const { data, info } = await sharp(source)
  .resize({ width: MAX_WIDTH, withoutEnlargement: true })
  .removeAlpha()
  .toColourspace('srgb')
  .raw()
  .toBuffer({ resolveWithObject: true })

for (let i = 0; i < data.length; i += 3) {
  // Scaling all channels by the brightest one's factor keeps the hue.
  const max = Math.max(data[i], data[i + 1], data[i + 2]) / 255
  if (max === 0) continue
  const factor = curve(max) / max
  for (let c = i; c < i + 3; c++) data[c] = Math.round(data[c] * factor)
}

const image = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
const outputs = [
  ['avif', image.clone().avif({ quality: 68, effort: 6, chromaSubsampling: '4:4:4' })],
  ['webp', image.clone().webp({ quality: 85, effort: 6, smartSubsample: true })],
]
for (const [ext, pipeline] of outputs) {
  const file = path.join(outDir, `${name}.${ext}`)
  const { size } = await pipeline.toFile(file)
  console.log(`${file} (${Math.round(size / 1024)} KB)`)
}
