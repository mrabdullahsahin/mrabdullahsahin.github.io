import type { APIRoute } from 'astro'
import { STATUS, getPosts, getProjects, projectYears } from '../lib/site'

const SITE = 'https://abdullahsahin.org'

export const GET: APIRoute = async () => {
  const projects = await getProjects()
  const writing = await getPosts()

  const projectLines = projects
    .map(
      (p) =>
        `- [${p.data.name}](${SITE}/projects/${p.id}/): ${p.data.description} ${STATUS[p.data.status].en} (${projectYears(p, 'en')}).`,
    )
    .join('\n')

  const writingLines = writing
    .map((w) => {
      const [year, month] = w.data.date.split('-')
      return `- [${w.data.title}](${SITE}/writing/${w.id}/): ${w.data.description} (${year}-${month}).`
    })
    .join('\n')

  const body = `# Abdullah Şahin

> Personal site of Abdullah Şahin, a software engineer who builds side projects and writes about what they teach. Bilingual (English/Turkish) static site. The honest version: some projects are alive, one was acquired, a few are gone.

The site is a single-author portfolio and writing collection. Language switches client-side (EN/TR) without changing the URL; the canonical content language is English. Each page is server-rendered HTML with no tracking.

## Projects

${projectLines}

## Writing

${writingLines}
- [Writing index](${SITE}/writing/): Full list of essays and notes.

## About

- [Homepage](${SITE}/): Summary numbers, a year-by-year timeline, projects with honest status (live / acquired / paused / sunset), the latest log entries and recent writing.
- [Log](${SITE}/log/): Dated entries on launches, features, sales, shutdowns and things learned.
- [Log RSS](${SITE}/log/rss.xml) and [Writing RSS](${SITE}/rss.xml)
- Contact: hello@abdullahsahin.org

## Optional

- [Sitemap](${SITE}/sitemap-index.xml): All indexable URLs.
`

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
