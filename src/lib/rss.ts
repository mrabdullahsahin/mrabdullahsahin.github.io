import { XML_HEADER, escapeXml } from './xml'

interface Item {
  title: string
  description: string
  pubDate: Date
  /** Path on this site. */
  link: string
  categories?: string[]
}

interface Feed {
  title: string
  description: string
  site: URL
  items: Item[]
}

const tag = (name: string, value: string, attrs = '') => `<${name}${attrs}>${escapeXml(value)}</${name}>`

/** RSS 2.0 feed. */
export function rss({ title, description, site, items }: Feed) {
  const body = items.map((item) => {
    const url = new URL(item.link, site).href
    return (
      '<item>' +
      tag('title', item.title) +
      tag('link', url) +
      tag('guid', url, ' isPermaLink="true"') +
      tag('description', item.description) +
      tag('pubDate', item.pubDate.toUTCString()) +
      (item.categories ?? []).map((c) => tag('category', c)).join('') +
      '</item>'
    )
  })
  const xml =
    `${XML_HEADER}<rss version="2.0"><channel>` +
    tag('title', title) +
    tag('description', description) +
    tag('link', site.href) +
    body.join('') +
    '</channel></rss>'
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } })
}
