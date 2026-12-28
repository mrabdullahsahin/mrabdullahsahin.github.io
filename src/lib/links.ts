import { withUtm, type Campaign } from './utm'

/**
 * Markdown plugin (Sätteri, Astro's built-in processor) for outbound links: opens them in a new tab
 * and adds UTM tags. Campaign is the collection, content is the file name.
 */
export const outboundLinks = {
  name: 'outbound-links',
  element: {
    filter: ['a'],
    visit(node: any, ctx: any) {
      const href = node.properties?.href
      if (typeof href !== 'string' || !/^(https?:)?\/\//i.test(href)) return
      ctx.setProperty(node, 'target', '_blank')
      // no 'noreferrer': the target site should see that the visit came from here
      ctx.setProperty(node, 'rel', ['noopener'])
      const match = ctx.fileURL?.pathname.match(/src\/content\/(projects|writing|log)\/(.+)\.md$/)
      if (match) ctx.setProperty(node, 'href', withUtm(href, match[1] as Campaign, decodeURIComponent(match[2])))
    },
  },
}
