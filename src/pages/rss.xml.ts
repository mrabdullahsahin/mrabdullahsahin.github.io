import type { APIContext } from 'astro'
import { rss } from '../lib/rss'
import { getPosts } from '../lib/site'

export async function GET(context: APIContext) {
  const posts = await getPosts()
  return rss({
    title: 'Abdullah Şahin | Yazılar',
    description: 'Side project’ler, topluluk ve yazılım üzerine yazılar.',
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.titleTr,
      description: p.data.descriptionTr,
      pubDate: new Date(p.data.date),
      link: `/writing/${p.id}/`,
      categories: [p.data.categoryTr],
    })),
  })
}
