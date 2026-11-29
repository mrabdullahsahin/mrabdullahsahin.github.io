import type { APIRoute, GetStaticPaths } from 'astro'
import { renderCard, type Card, type StripMark } from '../../lib/og'
import { STATUS, fmtDate, getLog, getPosts, getProjects, projectStart, projectYears, yearOf } from '../../lib/site'

export const getStaticPaths = (async () => {
  const [projects, posts, log] = await Promise.all([getProjects(), getPosts(), getLog()])

  const marks: StripMark[] = [...new Set(log.map((e) => e.year))]
    .sort((a, b) => a - b)
    .map((year) => ({ year, count: log.filter((e) => e.year === year).length }))

  // same figures as the home page hero
  const live = projects.filter((p) => STATUS[p.data.status].group === 'live').length
  const years = new Date().getFullYear() - Math.min(...projects.map((p) => yearOf(projectStart(p)))) + 1

  const cards: Record<string, Card> = {
    home: { type: 'home', cta: 'Explore the projects →', lead: `Software engineer. In ${years} years I've built ${projects.length} products, ${live} still alive. I write down what they teach me.`, marks },
    log: { type: 'section', cta: 'Read the log →', title: 'Log', description: 'What I shipped, sold, shut down and learned. Short, dated and honest.', marks },
    writing: { type: 'section', cta: 'Read the essays →', title: 'Writing', description: 'What side projects and community building taught me about software.', items: posts.map((p) => p.data.title) },
  }
  for (const p of projects) {
    const s = STATUS[p.data.status]
    cards[`projects/${p.id}`] = { type: 'page', cta: 'See the project →', pill: { label: s.en, group: s.group }, kicker: projectYears(p, 'en'), title: p.data.name, description: p.data.description, foot: p.data.stack }
  }
  for (const p of posts) {
    cards[`writing/${p.id}`] = { type: 'page', cta: 'Read the post →', kicker: `${p.data.category} · ${fmtDate(p.data.date, 'en')}`, title: p.data.title, description: p.data.description }
  }

  return Object.entries(cards).map(([slug, card]) => ({ params: { slug }, props: { card } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ card: Card }> = async ({ props }) =>
  new Response(new Uint8Array(await renderCard(props.card)), { headers: { 'Content-Type': 'image/png' } })
