// Regenerates favicons and app icons from public/abdullah-sahin-logo-black.svg.
// Run after changing the logo or the page background colour: pnpm icons
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const BG = '#fbfaf7' // --bg in public/assets/site.css
const logo = await readFile('public/abdullah-sahin-logo-black.svg', 'utf8')

/** The logo (400×457) centred on an opaque tile, so it stays visible on dark tabs and iOS. */
function tile(radius, scale) {
  const h = 512 * scale
  const w = (h * 400) / 457
  const inner = logo.replace(/<svg\b[^>]*?>/, `<svg x="${(512 - w) / 2}" y="${(512 - h) / 2}" width="${w}" height="${h}" viewBox="0 0 400 457" fill="none">`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${BG}"/>${inner}</svg>`
}

const png = (svg, size) => sharp(Buffer.from(svg), { density: 144 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer()

const rounded = tile(112, 0.82)
await writeFile('public/favicon.svg', rounded)
for (const size of [16, 32, 192, 512]) await writeFile(`public/favicon-${size}x${size}.png`, await png(rounded, size))
await writeFile('public/apple-touch-icon.png', await png(tile(0, 0.76), 180)) // iOS rounds it itself
await writeFile('public/icon-maskable-512x512.png', await png(tile(0, 0.62), 512))

// favicon.ico: PNG entries in an ICO container
const sizes = [16, 32, 48]
const images = await Promise.all(sizes.map((s) => png(rounded, s)))
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2)
head.writeUInt16LE(sizes.length, 4)
let offset = head.length
images.forEach((img, i) => {
  const at = 6 + 16 * i
  head.writeUInt8(sizes[i], at)
  head.writeUInt8(sizes[i], at + 1)
  head.writeUInt16LE(1, at + 4)
  head.writeUInt16LE(32, at + 6)
  head.writeUInt32LE(img.length, at + 8)
  head.writeUInt32LE(offset, at + 12)
  offset += img.length
})
await writeFile('public/favicon.ico', Buffer.concat([head, ...images]))
