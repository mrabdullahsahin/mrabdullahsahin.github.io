#!/usr/bin/env node
/**
 * Build-time GitHub statistics.
 *
 * - Reads `repo: owner/name` from src/content/projects/*.mdx
 * - Optionally discovers public repos tagged with the `portfolio` topic
 * - Clones each repo (history only, no file contents) into .cache/repos
 * - Computes commit statistics from `git log` and writes src/data/github.json
 *
 * Never fails the build: if GitHub or git is unreachable, the previous
 * values in src/data/github.json are kept.
 *
 * Env:
 *   GITHUB_TOKEN           optional, raises API limits (set automatically in Actions)
 *   GITHUB_OWNER           default "mrabdullahsahin"
 *   GITHUB_AUTHOR_PATTERN  regex matched against "name <email>", default "abdullah|mrabdullahsahin"
 *   PORTFOLIO_TOPIC        default "portfolio"
 *   SKIP_GITHUB_STATS=1    skip everything (fast local builds)
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname
const OUT = join(ROOT, 'src/data/github.json')
const CACHE = join(ROOT, '.cache/repos')
const OWNER = process.env.GITHUB_OWNER || 'mrabdullahsahin'
const AUTHOR = new RegExp(process.env.GITHUB_AUTHOR_PATTERN || 'abdullah|mrabdullahsahin', 'i')
const TOPIC = process.env.PORTFOLIO_TOPIC || 'portfolio'
const TOKEN = process.env.GITHUB_TOKEN || ''
const SESSION_GAP_MIN = 120
const SESSION_PAD_MIN = 30

const SKIP = /(^|\/)(node_modules|vendor|Pods|dist|build|\.git)\/|(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|Podfile\.lock)$/
const EXT = {
  astro: 'Astro', js: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript', jsx: 'JavaScript', ts: 'TypeScript', tsx: 'TypeScript',
  html: 'HTML', css: 'CSS', scss: 'SCSS', md: 'Markdown', mdx: 'MDX', yml: 'YAML', yaml: 'YAML', m: 'Objective-C', h: 'Objective-C',
  swift: 'Swift', py: 'Python', ipynb: 'Jupyter Notebook', rb: 'Ruby', php: 'PHP', go: 'Go', rs: 'Rust', vue: 'Vue', svelte: 'Svelte',
  storyboard: 'Storyboard', sh: 'Shell', java: 'Java', kt: 'Kotlin', cs: 'C#', dart: 'Dart', sql: 'SQL', liquid: 'Liquid',
}
const MARKERS = [
  ['astro.config.mjs', 'Astro'], ['astro.config.ts', 'Astro'], ['next.config.js', 'Next.js'], ['next.config.mjs', 'Next.js'],
  ['nuxt.config.ts', 'Nuxt'], ['svelte.config.js', 'SvelteKit'], ['vite.config.ts', 'Vite'], ['vite.config.js', 'Vite'],
  ['tailwind.config.js', 'Tailwind CSS'], ['tailwind.config.mjs', 'Tailwind CSS'], ['tailwind.config.ts', 'Tailwind CSS'],
  ['netlify.toml', 'Netlify'], ['vercel.json', 'Vercel'], ['Dockerfile', 'Docker'], ['docker-compose.yml', 'Docker Compose'],
  ['.github/workflows', 'GitHub Actions'], ['mkdocs.yml', 'MkDocs'], ['manage.py', 'Django'], ['_config.yml', 'Jekyll'],
  ['Podfile', 'CocoaPods'], ['Cargo.toml', 'Cargo'], ['go.mod', 'Go modules'], ['CNAME', 'Custom domain'],
]
const DEP_HINTS = {
  astro: 'Astro', react: 'React', next: 'Next.js', vue: 'Vue', svelte: 'Svelte', tailwindcss: 'Tailwind CSS',
  '@tailwindcss/vite': 'Tailwind CSS', express: 'Express', django: 'Django', flask: 'Flask', fastapi: 'FastAPI',
  prisma: 'Prisma', 'drizzle-orm': 'Drizzle', three: 'Three.js', gsap: 'GSAP', d3: 'D3',
}

const log = (...a) => console.log('[github-stats]', ...a)
const git = (cwd, args, opts = {}) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], timeout: 300_000, ...opts })

async function api(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'abdullahsahin.org-build', ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}) },
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`${res.status} ${path}`)
  return res.json()
}

function readProjectRepos() {
  const dir = join(ROOT, 'src/content/projects')
  const out = {}
  for (const f of readdirSync(dir).filter((f) => /\.mdx?$/.test(f))) {
    const fm = readFileSync(join(dir, f), 'utf8').split('---')[1] || ''
    const m = fm.match(/^repo:\s*['"]?([\w.-]+\/[\w.-]+)['"]?\s*$/m)
    if (m) out[m[1]] = f.replace(/\.mdx?$/, '')
  }
  return out
}

function syncRepo(full) {
  const dir = join(CACHE, full.replace('/', '__'))
  const url = `https://${TOKEN ? `x-access-token:${TOKEN}@` : ''}github.com/${full}.git`
  if (existsSync(join(dir, '.git')) || existsSync(join(dir, 'HEAD'))) {
    git(dir, ['fetch', '--quiet', '--filter=blob:none', 'origin', '+HEAD:refs/remotes/origin/HEAD'])
  } else {
    mkdirSync(CACHE, { recursive: true })
    git(CACHE, ['clone', '--quiet', '--filter=blob:limit=1m', '--no-checkout', url, dir], { env: { ...process.env, GIT_LFS_SKIP_SMUDGE: '1' } })
  }
  return dir
}

const ref = (dir) => {
  try { return git(dir, ['rev-parse', '--verify', 'origin/HEAD']).trim() } catch { return 'HEAD' }
}

function local(iso) {
  // iso like 2021-09-12T23:10:00+03:00 → local calendar values in the committer's own time zone
  const [d, t] = iso.split('T')
  const [y, m, day] = d.split('-').map(Number)
  const hour = Number(t.slice(0, 2))
  const wd = (new Date(Date.UTC(y, m - 1, day)).getUTCDay() + 6) % 7 // Mon = 0
  return { date: d, month: d.slice(0, 7), year: y, hour, wd, ms: Date.parse(iso) }
}

function stats(dir) {
  const head = ref(dir)
  const raw = git(dir, ['log', head, '--no-merges', '--date=iso-strict', '--numstat', '--format=@@%H%x09%an <%ae>%x09%ad%x09%s'])
  const commits = []
  let cur = null
  for (const line of raw.split('\n')) {
    if (line.startsWith('@@')) {
      const [, who, ad, subject] = line.slice(2).split('\t')
      cur = { mine: AUTHOR.test(who), at: ad, s: subject || '', add: 0, del: 0, files: [] }
      commits.push(cur)
    } else if (cur && line.trim()) {
      const [a, r, f] = line.split('\t')
      if (!f || SKIP.test(f)) continue
      cur.add += Number(a) || 0
      cur.del += Number(r) || 0
      cur.files.push(f.replace(/^"|"$/g, ''))
    }
  }
  const mine = commits.filter((c) => c.mine).map((c) => ({ ...c, l: local(c.at) })).sort((a, b) => a.l.ms - b.l.ms)
  if (!mine.length) return null

  const days = [...new Set(mine.map((c) => c.l.date))].sort()
  let streak = 1, best = 1
  for (let i = 1; i < days.length; i++) {
    streak = (Date.parse(days[i]) - Date.parse(days[i - 1])) / 864e5 === 1 ? streak + 1 : 1
    best = Math.max(best, streak)
  }
  const sessions = []
  let s0 = mine[0].l.ms, prev = s0
  for (const c of mine.slice(1)) {
    if (c.l.ms - prev > SESSION_GAP_MIN * 6e4) { sessions.push([s0, prev]); s0 = c.l.ms }
    prev = c.l.ms
  }
  sessions.push([s0, prev])
  const minutes = sessions.reduce((t, [a, b]) => t + (b - a) / 6e4 + SESSION_PAD_MIN, 0)

  const count = (key) => mine.reduce((o, c) => ((o[key(c)] = (o[key(c)] || 0) + 1), o), {})
  const weekday = Array(7).fill(0), hour = Array(24).fill(0)
  mine.forEach((c) => { weekday[c.l.wd]++; hour[c.l.hour]++ })
  const byDay = count((c) => c.l.date)
  const busiest = Object.entries(byDay).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const fileCount = {}
  mine.forEach((c) => c.files.forEach((f) => (fileCount[f] = (fileCount[f] || 0) + 1)))

  return {
    commits: mine.length,
    others: commits.length - mine.length,
    first: mine[0].at,
    last: mine[mine.length - 1].at,
    activeDays: days.length,
    spanDays: Math.round((Date.parse(days[days.length - 1]) - Date.parse(days[0])) / 864e5) + 1,
    longestStreak: best,
    sessions: sessions.length,
    hours: Math.round(minutes / 6) / 10,
    avgSessionMin: Math.round(minutes / sessions.length),
    added: mine.reduce((t, c) => t + c.add, 0),
    removed: mine.reduce((t, c) => t + c.del, 0),
    weekday,
    hour,
    months: count((c) => c.l.month),
    busiestDay: { date: busiest[0], commits: busiest[1] },
    topFiles: Object.entries(fileCount).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([path, n]) => ({ path, commits: n })),
    head,
  }
}

function filesAtHead(dir, head) {
  return git(dir, ['ls-tree', '-r', '-l', head]).split('\n').map((l) => {
    const m = l.match(/^\S+ blob \S+\s+(\d+)\t(.+)$/)
    return m ? { size: Number(m[1]), path: m[2] } : null
  }).filter(Boolean)
}

function techFromTree(dir, head) {
  const files = filesAtHead(dir, head).filter((f) => !SKIP.test(f.path))
  const bytes = {}
  for (const f of files) {
    const ext = (f.path.match(/\.([A-Za-z0-9]+)$/) || [])[1]
    const lang = ext && EXT[ext.toLowerCase()]
    if (lang) bytes[lang] = (bytes[lang] || 0) + f.size
  }
  const paths = new Set(files.map((f) => f.path))
  const dirs = new Set(files.map((f) => f.path.split('/').slice(0, -1).join('/')))
  const infra = []
  for (const [marker, label] of MARKERS) if ((paths.has(marker) || dirs.has(marker)) && !infra.includes(label)) infra.push(label)

  let deps = []
  try {
    const pkg = JSON.parse(git(dir, ['show', `${head}:package.json`]))
    deps = [...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.devDependencies || {})]
  } catch {}
  try {
    const req = git(dir, ['show', `${head}:requirements.txt`])
    deps.push(...req.split('\n').map((l) => l.split(/[=<>~!\s]/)[0].trim()).filter((l) => l && !l.startsWith('#')))
  } catch {}
  deps = [...new Set(deps)].filter((d) => !d.startsWith('@types/')).sort((a, b) => a.localeCompare(b))
  for (const d of deps) {
    const hint = DEP_HINTS[d.toLowerCase()]
    if (hint && !infra.includes(hint)) infra.push(hint)
  }
  return { bytes, infra, deps }
}

const pct = (bytes) => {
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1
  return Object.entries(bytes)
    .filter(([k]) => !['JSON', 'SVG', 'CSV', 'XML'].includes(k))
    .sort((a, b) => b[1] - a[1])
    .map(([name, b]) => ({ name, percent: Math.round((b / total) * 1000) / 10 }))
    .filter((l) => l.percent >= 0.5)
    .slice(0, 8)
}

async function main() {
  const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { repos: {}, discovered: [] }
  if (process.env.SKIP_GITHUB_STATS) return log('skipped (SKIP_GITHUB_STATS)')

  const linked = readProjectRepos()
  const result = { generatedAt: new Date().toISOString(), owner: OWNER, repos: {}, discovered: previous.discovered || [] }

  // 1. Discover repos tagged with the portfolio topic (needs the API; keeps the previous list on failure).
  try {
    const repos = await api(`/users/${OWNER}/repos?per_page=100&type=owner&sort=pushed`)
    result.discovered = repos
      .filter((r) => !r.fork && !r.archived && (r.topics || []).includes(TOPIC) && !linked[r.full_name])
      .map((r) => ({
        repo: r.full_name, name: r.name, description: r.description || '', url: r.homepage || '', stars: r.stargazers_count,
        created: r.created_at, pushed: r.pushed_at, topics: (r.topics || []).filter((t) => t !== TOPIC),
      }))
    log(`discovered ${result.discovered.length} repo(s) with topic "${TOPIC}"`)
  } catch (e) {
    log(`discovery skipped: ${e.message}`)
  }

  const all = [...Object.keys(linked), ...result.discovered.map((d) => d.repo)]
  for (const full of all) {
    try {
      const dir = syncRepo(full)
      const s = stats(dir)
      if (!s) { log(`${full}: no commits by author`); continue }
      const tech = techFromTree(dir, s.head)
      let languages = pct(tech.bytes)
      try {
        const gh = await api(`/repos/${full}/languages`)
        if (Object.keys(gh).length) languages = pct(gh)
      } catch {}
      delete s.head
      result.repos[full] = { ...s, languages, infra: tech.infra, dependencies: tech.deps, url: `https://github.com/${full}` }
      log(`${full}: ${s.commits} commits, ~${s.hours} h`)
    } catch (e) {
      log(`${full}: failed (${e.message.split('\n')[0]}), keeping previous data`)
      if (previous.repos?.[full]) result.repos[full] = previous.repos[full]
    }
  }

  mkdirSync(join(ROOT, 'src/data'), { recursive: true })
  writeFileSync(OUT, JSON.stringify(result, null, 2) + '\n')
  log(`wrote ${Object.keys(result.repos).length} repo(s) to src/data/github.json`)
}

main().catch((e) => {
  log(`unexpected error, keeping previous data: ${e.message}`)
  process.exit(0)
})
