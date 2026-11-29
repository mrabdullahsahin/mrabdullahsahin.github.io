/**
 * Social share images (1200×630), drawn at build time from the same data and
 * colours as the site, so they never go stale. Keep colours in sync with
 * the light theme in public/assets/site.css.
 */
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const C = { bg: '#fbfaf7', ink: '#1a1a18', soft: '#3f3e3a', muted: '#5f5e59', line: '#e6e4df', line2: '#cfcdc6', track: '#eceae4', live: '#1f7a3a', acc: '#b8461a' }
export const PILL = {
  live: { bg: '#ddefe2', fg: '#155a2a' },
  sold: { bg: '#f7ecd0', fg: '#6b4500' },
  paused: { bg: '#e2e7f3', fg: '#26375e' },
  closed: { bg: '#eceae4', fg: '#5f5e59' },
} as const

// Arial / Helvetica / Liberation Sans share metrics, so wrapping matches locally and on CI.
const FONT = "Helvetica Neue, Helvetica, Arial, Liberation Sans, sans-serif"
const W = 1200, H = 630, X = 80, INNER = W - X * 2

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Rough advance width in em; enough to decide where lines break. */
const em = (s: string) =>
  [...s].reduce((t, c) => t + (/[ iIıİjl.,:;'’|!]/.test(c) ? 0.28 : /[frt()\-]/.test(c) ? 0.36 : /[mwMW@]/.test(c) ? 0.86 : /\p{Lu}/u.test(c) ? 0.69 : 0.56), 0)

function wrap(text: string, size: number, maxWidth: number, maxLines: number) {
  const lines: string[] = []
  for (const word of text.split(/\s+/)) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word
    if (lines.length && em(next) * size <= maxWidth) lines[lines.length - 1] = next
    else lines.push(word)
  }
  if (lines.length <= maxLines) return lines
  const cut = lines.slice(0, maxLines)
  cut[maxLines - 1] = cut[maxLines - 1].replace(/[\s.,;:—-]*\S*$/, '…')
  return cut
}

/** Largest size at which the whole text fits in maxLines. */
function fit(text: string, sizes: number[], maxLines: number) {
  const size = sizes.find((s) => wrap(text, s, INNER, 99).length <= maxLines) ?? sizes[sizes.length - 1]
  return { size, lines: wrap(text, size, INNER, maxLines) }
}

const txt = (x: number, y: number, s: string, size: number, fill: string, weight = 400, extra = '') =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(s)}</text>`

const block = (y: number, lines: string[], size: number, lh: number, fill: string, weight = 400, extra = '') =>
  lines.map((l, i) => txt(X, y + i * size * lh, l, size, fill, weight, extra)).join('')

export type StripMark = { year: number; count: number }

/** The home page timeline strip. */
function strip(marks: StripMark[], y: number) {
  if (!marks.length) return ''
  const now = new Date().getFullYear()
  const first = marks[0].year
  const span = Math.max(1, Math.max(now, marks[marks.length - 1].year) - first)
  const x0 = X + 30, w = INNER - 60
  const every = Math.ceil(marks.length / 12)
  return (
    `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x0 + w}" y1="0" y2="0"><stop offset="0" stop-color="${C.line2}"/><stop offset="1" stop-color="${C.live}"/></linearGradient></defs>` +
    `<rect x="${x0}" y="${y - 3}" width="${w}" height="6" rx="3" fill="url(#g)"/>` +
    marks
      .map((m, i) => {
        const x = x0 + ((m.year - first) / span) * w
        const r = (14 + Math.min(m.count, 5) * 4) / 2
        const color = m.year === now ? C.acc : C.ink
        const label = (marks.length - 1 - i) % every === 0 ? txt(x, y - 30, String(m.year), 20, C.ink, 700, 'text-anchor="middle"') : ''
        return `${label}<circle cx="${x}" cy="${y}" r="${r + 4}" fill="${color}"/><circle cx="${x}" cy="${y}" r="${r + 2.5}" fill="${C.bg}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
      })
      .join('')
  )
}

type Base =
  | { type: 'home'; lead: string; marks: StripMark[] }
  | { type: 'section'; title: string; description: string; marks?: StripMark[]; items?: string[] }
  | { type: 'page'; kicker: string; pill?: { label: string; group: keyof typeof PILL }; title: string; description: string; foot?: string }

export type Card = Base & { cta: string }

/** Call-to-action button, bottom left. */
function button(label: string) {
  const w = Math.round(em(label) * 26 * 1.06) + 64
  return `<rect x="${X}" y="528" width="${w}" height="60" rx="30" fill="${C.ink}"/>` + txt(X + w / 2, 567, label, 26, C.bg, 700, 'text-anchor="middle"')
}

function body(card: Card) {
  if (card.type === 'home') {
    const t = fit(card.lead, [58, 52, 46], 3)
    return block(232, t.lines, t.size, 1.28, C.ink, 500, 'letter-spacing="-0.6"') + strip(card.marks, 466)
  }
  if (card.type === 'section') {
    const d = wrap(card.description, 32, INNER, 2)
    return (
      txt(X, 258, card.title, 96, C.ink, 700, 'letter-spacing="-2.5"') +
      block(322, d, 32, 1.4, C.soft) +
      (card.marks ? strip(card.marks, 466) : '') +
      (card.items ?? [])
        .slice(0, 2)
        .map((it, i) => `<rect x="${X}" y="${398 + i * 60}" width="${INNER}" height="1" fill="${C.line2}"/>` + txt(X, 440 + i * 60, wrap(it, 28, INNER, 1)[0], 28, C.ink, 700))
        .join('')
    )
  }
  const t = fit(card.title, [80, 68, 58, 50], 3)
  const top = 160
  let head = ''
  let kx = X
  if (card.pill) {
    const p = PILL[card.pill.group]
    const w = Math.round(em(card.pill.label) * 24 * 1.06) + 62
    head += `<rect x="${X}" y="${top}" width="${w}" height="44" rx="22" fill="${p.bg}"/><circle cx="${X + 24}" cy="${top + 22}" r="6" fill="${p.fg}"/>` + txt(X + 40, top + 30, card.pill.label, 24, p.fg, 700)
    kx = X + w + 20
  }
  head += txt(kx, top + 30, card.kicker, 24, C.muted)
  const titleY = top + 56 + t.size
  const descY = titleY + (t.lines.length - 1) * t.size * 1.12 + 62
  const room = Math.floor((500 - descY) / 45) + 1
  return (
    head +
    block(titleY, t.lines, t.size, 1.12, C.ink, 700, 'letter-spacing="-1.8"') +
    (room > 0 ? block(descY, wrap(card.description, 32, INNER, Math.min(room, 3)), 32, 1.4, C.soft) : '') +
    (card.foot ? txt(W - X, 566, wrap(card.foot, 22, 640, 1)[0], 22, C.muted, 400, 'text-anchor="end"') : '')
  )
}

let logo: Promise<Buffer> | undefined
const loadLogo = () => (logo ??= readFile('public/abdullah-sahin-logo-black.svg').then((svg) => sharp(svg, { density: 144 }).resize({ height: 64 }).png().toBuffer()))

export async function renderCard(card: Card) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<rect width="${W}" height="${H}" fill="${C.bg}"/>` +
    txt(X + 74, 90, 'Abdullah Şahin', 30, C.ink, 700) +
    txt(W - X, 90, 'abdullahsahin.org', 24, C.muted, 400, 'text-anchor="end"') +
    `<rect x="${X}" y="124" width="${INNER}" height="1.5" fill="${C.ink}"/>` +
    body(card) +
    button(card.cta) +
    `</svg>`
  return sharp(Buffer.from(svg))
    .composite([{ input: await loadLogo(), left: X, top: 47 }])
    .png({ compressionLevel: 9 })
    .toBuffer()
}
