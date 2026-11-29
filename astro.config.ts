import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import rehypeExternalLinks from 'rehype-external-links'
import rehypeUtm from './src/lib/rehype-utm'

export default defineConfig({
  site: 'https://abdullahsahin.org',
  // keep Astro 5 whitespace handling; the 'jsx' default drops spaces between inline elements
  compressHTML: true,
  // CSS ships inside each page (about 6 kB gzipped), so nothing blocks the first paint
  build: { inlineStylesheets: 'always' },
  // fetch the next page when a link is hovered or focused
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  markdown: {
    processor: unified({
      rehypePlugins: [
        // no 'noreferrer': the target site should see that the visit came from here
        [rehypeExternalLinks, { target: '_blank', rel: ['noopener'] }],
        rehypeUtm,
      ],
    }),
  },
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/offline') })],
})
