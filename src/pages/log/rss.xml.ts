import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { KINDS, getLog, sortKey } from '../../lib/site'

export async function GET(context: APIContext) {
  const log = await getLog()
  return rss({
    title: 'Abdullah Şahin | Günlük',
    description: 'Lansmanlar, özellikler, satışlar, kapanışlar ve öğrendiklerim.',
    site: context.site!,
    trailingSlash: false,
    items: log.map((e) => ({
      title: `${KINDS[e.kind].tr}${e.project ? ` · ${e.project.name}` : ''}`,
      description: e.tr,
      pubDate: new Date(sortKey(e.date).replace(/-00/g, '-01')),
      link: `/log/?year=${e.year}#e-${e.id}`,
    })),
  })
}
