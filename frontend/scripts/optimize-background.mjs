// Usage: yarn optimize-background path/to/still.jpg [name]
// Writes three files to public/backgrounds: <name>.avif (up to 2560px wide), <name>-phone.avif
// and <name>.webp (the fallback for old browsers).
//
// Always start from the best original (TMDB's "original" size is good): never re-compress a file
// from public/backgrounds, and don't brighten it. Both make compression blocks visible.
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const [source, name = path.parse(source ?? '').name] = process.argv.slice(2)
if (!source) {
  console.error('Usage: yarn optimize-background <image> [name]')
  process.exit(1)
}

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'backgrounds')
const resized = (width) => sharp(source).resize({ width, withoutEnlargement: true })
// 10 bits keep dark gradients from banding.
const avif = { effort: 4, chromaSubsampling: '4:4:4', bitdepth: 10 }

const outputs = [
  [`${name}.avif`, resized(2560).avif({ ...avif, quality: 76 })],
  [`${name}-phone.avif`, resized(1920).avif({ ...avif, quality: 62 })],
  [`${name}.webp`, resized(1920).webp({ quality: 85, smartSubsample: true })],
]
for (const [file, pipeline] of outputs) {
  const { size } = await pipeline.toFile(path.join(outDir, file))
  console.log(`${file} (${Math.round(size / 1024)} KB)`)
}
