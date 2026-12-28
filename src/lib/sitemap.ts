import { writeFile } from 'node:fs/promises'
import type { AstroIntegration } from 'astro'
import { XML_HEADER, escapeXml } from './xml'

const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
const HIDDEN = /^(404|500|offline)\/?$/

/** Writes sitemap-index.xml (the address in robots.txt) and sitemap-0.xml after the build. */
export function sitemap(): AstroIntegration {
  let site: string
  return {
    name: 'sitemap',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site!
      },
      'astro:build:done': async ({ dir, pages }) => {
        const loc = (path: string) => `<loc>${escapeXml(new URL(path, site).href)}</loc>`
        const urls = pages
          .map((p) => p.pathname)
          .filter((path) => !HIDDEN.test(path))
          .sort()
          .map((path) => `<url>${loc(path)}</url>`)
        await writeFile(new URL('sitemap-0.xml', dir), `${XML_HEADER}<urlset ${NS}>${urls.join('')}</urlset>`)
        await writeFile(
          new URL('sitemap-index.xml', dir),
          `${XML_HEADER}<sitemapindex ${NS}><sitemap>${loc('sitemap-0.xml')}</sitemap></sitemapindex>`,
        )
      },
    },
  }
}
