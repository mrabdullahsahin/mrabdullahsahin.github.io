/** schema.org graph for one page (JSON-LD). */
const SITE = 'https://abdullahsahin.org'
const NAME = 'Abdullah Şahin'
const PERSON = `${SITE}/#person`
const WEBSITE = `${SITE}/#website`

export type Crumb = { name: string; path: string }

interface Page {
  path: string
  title: string
  description: string
  image: string
  article?: { publishedTime: string; section: string; headline: string }
  crumbs: Crumb[]
}

export function jsonLdFor({ path, title, description, image, article, crumbs }: Page) {
  const url = `${SITE}${path}`
  const home = path === '/'

  const person = {
    '@type': 'Person',
    '@id': PERSON,
    name: NAME,
    url: `${SITE}/`,
    jobTitle: 'Software Engineer',
    email: 'hello@abdullahsahin.org',
    sameAs: ['https://github.com/mrabdullahsahin'],
  }
  const website = { '@type': 'WebSite', '@id': WEBSITE, name: NAME, alternateName: 'abdullahsahin.org', url: `${SITE}/`, inLanguage: ['en', 'tr'], publisher: { '@id': PERSON } }

  const page = {
    '@type': home ? 'ProfilePage' : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    isPartOf: { '@id': WEBSITE },
    ...(home && { mainEntity: { '@id': PERSON } }),
  }

  const graph: object[] = [person, website, page]

  if (article)
    graph.push({
      '@type': 'BlogPosting',
      headline: article.headline,
      description,
      url,
      image,
      datePublished: article.publishedTime,
      articleSection: article.section,
      mainEntityOfPage: { '@id': `${url}#webpage` },
      author: { '@type': 'Person', '@id': PERSON, name: NAME, url: `${SITE}/` },
      publisher: { '@id': PERSON },
    })

  if (crumbs.length > 0)
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [{ name: NAME, path: '/' }, ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: `${SITE}${c.path}` })),
    })

  // "<" is escaped so text content can never close the script tag
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}
