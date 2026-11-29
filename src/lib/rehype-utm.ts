import { withUtm, type Campaign } from './utm'

/** Tags outbound links in Markdown/MDX: campaign is the collection, content is the file name. */
export default function rehypeUtm() {
  return (tree: any, file: { path?: string }) => {
    const match = file.path?.match(/src\/content\/(projects|writing|log)\/(.+)\.mdx?$/)
    if (!match) return
    const [, campaign, slug] = match
    const walk = (node: any) => {
      if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
        node.properties.href = withUtm(node.properties.href, campaign as Campaign, slug)
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}
