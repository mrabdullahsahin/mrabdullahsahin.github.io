import { getCollection, type CollectionEntry } from 'astro:content'
import github from '../data/github.json'

export type Project = CollectionEntry<'projects'>
export type Post = CollectionEntry<'writing'>
export type Lang = 'tr' | 'en'

/* ------------------------------------------------------------------ status */

export const STATUS = {
  live: { group: 'live', tr: 'Yaşıyor', en: 'Live', tabTr: 'Yaşayan', tabEn: 'Live', noteTr: 'Hâlâ geliştiriyorum', noteEn: 'Still building it', order: 0 },
  'open-source': { group: 'live', tr: 'Açık kaynak', en: 'Open source', tabTr: 'Yaşayan', tabEn: 'Live', noteTr: 'Kodu herkese açık', noteEn: 'Code is public', order: 1 },
  acquired: { group: 'sold', tr: 'Satıldı', en: 'Acquired', tabTr: 'Satılan', tabEn: 'Acquired', noteTr: 'Yeni sahibine devredildi', noteEn: 'Handed over to a new owner', order: 2 },
  paused: { group: 'paused', tr: 'Ara verildi', en: 'Paused', tabTr: 'Ara verilen', tabEn: 'Paused', noteTr: 'Dondurdum, dönebilirim', noteEn: 'On ice, may come back', order: 3 },
  sunset: { group: 'closed', tr: 'Kapandı', en: 'Sunset', tabTr: 'Kapanan', tabEn: 'Sunset', noteTr: 'Yayından kalktı', noteEn: 'No longer online', order: 4 },
  failed: { group: 'closed', tr: 'Kapandı', en: 'Failed', tabTr: 'Kapanan', tabEn: 'Sunset', noteTr: 'Tutmadı', noteEn: 'Did not work out', order: 5 },
} as const
export type Status = keyof typeof STATUS
export const GROUP_ORDER = ['live', 'sold', 'paused', 'closed'] as const

/* -------------------------------------------------------------------- kinds */

export const KINDS = {
  launch: { tr: 'Lansman', en: 'Launch' },
  feature: { tr: 'Özellik', en: 'Feature' },
  sold: { tr: 'Satış', en: 'Sale' },
  close: { tr: 'Kapanış', en: 'Sunset' },
  learn: { tr: 'Öğrendim', en: 'Learned' },
  life: { tr: 'Hayat', en: 'Life' },
  note: { tr: 'Not', en: 'Note' },
  commit: { tr: 'Kod', en: 'Code' },
} as const
export type Kind = keyof typeof KINDS

/* -------------------------------------------------------------------- dates */

export const MONTHS = {
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}
export const MONTHS_SHORT = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}
export const WEEKDAYS = {
  tr: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
}

/** "2021-03-14" → "14 Mart 2021"; "2021-03" → "Mart 2021"; "2021" → "2021" */
export function fmtDate(iso: string, lang: Lang, withYear = true) {
  const [y, m, d] = iso.split('-').map(Number)
  if (!m) return String(y)
  const month = MONTHS[lang][m - 1]
  const base = d ? (lang === 'tr' ? `${d} ${month}` : `${month} ${d}`) : month
  return withYear ? (lang === 'tr' ? `${base} ${y}` : d ? `${base}, ${y}` : `${base} ${y}`) : base
}
export const yearOf = (iso: string) => Number(iso.slice(0, 4))
/** sortable key; partial dates sort to the start of their period */
export const sortKey = (iso: string) => (iso + '-00-00').slice(0, 10)

export const projectStart = (p: Project) => p.data.start ?? (p.data.years.match(/\d{4}/)?.[0] || '1970')
export const projectEnd = (p: Project) => p.data.end ?? (STATUS[p.data.status].group === 'live' ? undefined : p.data.years.match(/\d{4}(?!.*\d{4})/)?.[0])
export function projectYears(p: Project, lang: Lang) {
  const s = yearOf(projectStart(p))
  const e = projectEnd(p)
  if (!e) return lang === 'tr' ? `${s} → bugün` : `${s} → today`
  return yearOf(e) === s ? String(s) : `${s} → ${yearOf(e)}`
}

/* ------------------------------------------------------------- collections */

/** Repos tagged with the portfolio topic on GitHub that have no project file yet. */
function discoveredProjects(existing: Project[]): Project[] {
  const linked = new Set(existing.map((p) => p.data.repo).filter(Boolean))
  return githubData.discovered
    .filter((d) => !linked.has(d.repo))
    .map((d) => ({
      id: d.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      collection: 'projects',
      body: undefined,
      data: {
        name: d.name, years: d.created.slice(0, 4), status: 'open-source', description: d.description || d.name,
        descriptionTr: d.description || d.name, start: d.created.slice(0, 10), repo: d.repo, url: d.url || undefined,
        current: false, timeline: [], order: 50, draft: false,
      },
    })) as unknown as Project[]
}

export async function getProjects() {
  const files = await getCollection('projects', ({ data }) => !data.draft)
  const list = [...files, ...discoveredProjects(files)]
  return list.sort(
    (a, b) =>
      STATUS[a.data.status].order - STATUS[b.data.status].order ||
      a.data.order - b.data.order ||
      sortKey(projectStart(b)).localeCompare(sortKey(projectStart(a))),
  )
}

export async function getPosts() {
  const list = await getCollection('writing', ({ data }) => !data.draft)
  return list.sort((a, b) => b.data.date.localeCompare(a.data.date))
}

export type LogItem = {
  id: string
  date: string
  year: number
  kind: Kind
  tr: string
  en: string
  project?: { id: string; name: string }
  link?: string
  auto: boolean
}

/**
 * Manual entries from src/content/log plus automatic ones:
 * project launches/endings (from start/end) — unless a manual entry
 * of the same kind already exists for that project.
 */
export async function getLog(): Promise<LogItem[]> {
  const projects = await getProjects()
  const byId = new Map(projects.map((p) => [p.id, p]))
  const manual = await getCollection('log', ({ data }) => !data.draft)
  const items: LogItem[] = manual.map((e) => {
    const p = e.data.project ? byId.get(e.data.project.id) : undefined
    return {
      id: e.id,
      date: e.data.date,
      year: yearOf(e.data.date),
      kind: e.data.kind,
      tr: e.data.tr,
      en: e.data.en ?? e.data.tr,
      project: p ? { id: p.id, name: p.data.name } : undefined,
      link: e.data.link,
      auto: false,
    }
  })
  const has = (pid: string, kind: Kind) => items.some((i) => i.project?.id === pid && i.kind === kind)
  for (const p of projects) {
    const proj = { id: p.id, name: p.data.name }
    if (!has(p.id, 'launch')) {
      const d = projectStart(p)
      items.push({ id: `auto-${p.id}-launch`, date: d, year: yearOf(d), kind: 'launch', tr: `${p.data.name} yayında. ${p.data.descriptionTr}`, en: `${p.data.name} is live. ${p.data.description}`, project: proj, auto: true })
    }
    const end = projectEnd(p)
    const group = STATUS[p.data.status].group
    if (end && (group === 'closed' || group === 'sold')) {
      const kind: Kind = group === 'sold' ? 'sold' : 'close'
      if (!has(p.id, kind))
        items.push({
          id: `auto-${p.id}-${kind}`, date: end, year: yearOf(end), kind,
          tr: kind === 'sold' ? `${p.data.name} satıldı.` : `${p.data.name} kapandı.`,
          en: kind === 'sold' ? `${p.data.name} was acquired.` : `${p.data.name} was sunset.`,
          project: proj, auto: true,
        })
    }
  }
  return items.sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || a.id.localeCompare(b.id))
}

/* ------------------------------------------------------------------ github */

type GH = typeof github
export type RepoStats = GH['repos'][keyof GH['repos']]
export const githubData = github as unknown as {
  generatedAt: string
  owner: string
  repos: Record<string, RepoStats & { languages: { name: string; percent: number }[]; infra: string[]; dependencies: string[]; url: string }>
  discovered: { repo: string; name: string; description: string; url: string; created: string; pushed: string; topics: string[] }[]
}
export const repoStats = (repo?: string) => (repo ? githubData.repos[repo] : undefined)

/* ----------------------------------------------------------- text analysis */

/** Pull the plain text of one language block out of an MDX body. */
export function plainText(mdx: string, lang: Lang) {
  const block = mdx.match(new RegExp(`<Lang lang="${lang}">([\\s\\S]*?)</Lang>`))?.[1] ?? mdx
  return block
    .replace(/^import .*$/gm, '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^>\s?/gm, '')
    .replace(/[*_`~]/g, '')
}

export function headingsOf(mdx: string, lang: Lang) {
  const block = mdx.match(new RegExp(`<Lang lang="${lang}">([\\s\\S]*?)</Lang>`))?.[1] ?? mdx
  return [...block.matchAll(/^(#{2,4})\s+(.+)$/gm)].map((m) => ({ depth: m[1].length, text: m[2].replace(/[*_`]/g, '').trim() }))
}

export function textStats(mdx: string, lang: Lang) {
  const text = plainText(mdx, lang)
  const lines = text.split('\n')
  const body = lines.filter((l) => !/^#{1,6}\s/.test(l)).join('\n')
  const words = (body.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,₺$%–-]*/gu) || []).map((w) => w.replace(/[.,]+$/, ''))
  const W = Math.max(1, words.length)
  const sentences = Math.max(1, body.split(/[.!?…]+(?=\s|$)|\n\s*\n/).filter((s) => /\p{L}/u.test(s)).length)
  const letters = (body.match(/\p{L}/gu) || []).length
  const paragraphs = body.split(/\n\s*\n/).filter((p) => /\p{L}/u.test(p)).length
  const unique = new Set(words.map((w) => w.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-US').replace(/['’].*$/, ''))).size
  const longest = words.filter((w) => /^\p{L}+$/u.test(w)).reduce((a, b) => (b.length > a.length ? b : a), '')
  let score: number
  if (lang === 'tr') {
    // Ateşman (1997): 198.825 − 40.175·(hece/kelime) − 2.610·(kelime/cümle); Türkçede hece ≈ ünlü sayısı
    const vowels = (body.toLocaleLowerCase('tr-TR').match(/[aeıioöuü]/g) || []).length
    score = 198.825 - 40.175 * (vowels / W) - 2.61 * (W / sentences)
  } else {
    // Flesch reading ease with a simple syllable estimate
    const syl = words.reduce((t, w) => t + Math.max(1, (w.toLowerCase().replace(/e$/, '').match(/[aeiouy]+/g) || []).length), 0)
    score = 206.835 - 1.015 * (W / sentences) - 84.6 * (syl / W)
  }
  score = Math.round(Math.max(0, Math.min(100, score)))
  const level =
    score >= 90 ? ['çok kolay', 'very easy'] : score >= 70 ? ['kolay', 'easy'] : score >= 50 ? ['orta güçlükte', 'fairly difficult'] : score >= 30 ? ['zor', 'difficult'] : ['çok zor', 'very difficult']
  return {
    words: words.length,
    letters,
    sentences,
    paragraphs,
    unique,
    longest,
    readMin: Math.max(1, Math.round(words.length / 200)),
    aloudMin: Math.max(1, Math.round(words.length / 130)),
    perSentence: Math.round((words.length / sentences) * 10) / 10,
    score,
    level: lang === 'tr' ? level[0] : level[1],
  }
}

export const fmtNum = (n: number, lang: Lang) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US')
