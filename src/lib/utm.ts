const HOST = 'abdullahsahin.org'

export type Campaign = 'projects' | 'writing' | 'log'

/**
 * Adds UTM parameters to links that leave this site. Subdomains count as outside.
 * Parameters already written on a link are kept.
 */
export function withUtm(href: string, campaign: Campaign, content: string) {
  if (!/^https?:\/\//i.test(href)) return href
  const url = new URL(href)
  if (url.hostname === HOST || url.hostname === `www.${HOST}`) return href
  const params = { utm_source: HOST, utm_medium: 'referral', utm_campaign: campaign, utm_content: content }
  for (const [key, value] of Object.entries(params)) {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value)
  }
  return url.href
}
