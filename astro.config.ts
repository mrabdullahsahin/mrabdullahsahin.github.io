import { defineConfig } from 'astro/config'
import { satteri } from '@astrojs/markdown-satteri'
import { outboundLinks } from './src/lib/links'
import { sitemap } from './src/lib/sitemap'

export default defineConfig({
  site: 'https://abdullahsahin.org',
  // keep Astro 5 whitespace handling; the 'jsx' default drops spaces between inline elements
  compressHTML: true,
  // CSS ships inside each page (about 6 kB gzipped), so nothing blocks the first paint
  build: { inlineStylesheets: 'always' },
  // fetch the next page when a link is hovered or focused
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: {
    processor: satteri({ hastPlugins: [outboundLinks] }),
  },
  integrations: [sitemap()],
})
