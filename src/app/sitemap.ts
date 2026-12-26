import type { MetadataRoute } from 'next'
import { archives } from '@/lib/post-64-archives'
import pages from '@/data/post-64/pages.json'
import { newsPosts } from '@/data/news'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://americanlegionpost64.org'
  const published = new Map(pages.filter(({ date }) => date).map(({ path, date }) => [path, date]))
  const staticRoutes = [
    '/',
    '/about',
    '/who-we-are/',
    '/cookie-policy/',
    '/terms-of-service/',
    ...[...pages, ...archives].filter((page) => page.path !== '/').map((page) => page.path),
    '/who-we-are/our-organization/',
    '/leadership',
    '/history',
    '/news',
    '/calendar',
    '/newsletter',
    '/contact',
    '/members',
    '/donate',
    '/ada-compliance',
    '/privacy-policy',
    '/sitemap',
  ]
  // Only a date the Post published. Stamping every page with the build's date tells
  // search engines that all of them changed, so they learn to ignore it.
  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((path) => ({
    url: `${baseUrl}${path.endsWith('/') ? path : path + '/'}`,
    ...(published.has(path) && { lastModified: new Date(published.get(path)!) }),
    changeFrequency: 'monthly' as const,
    priority: path === '/' ? 1 : 0.7,
  }))

  // A story that retells one of the pages above names that page as its canonical address.
  const originals = newsPosts.filter((post) => !post.sourceUrl)
  const newsEntries: MetadataRoute.Sitemap = originals.map((post) => ({
    url: `${baseUrl}/news/${post.slug}/`,
    lastModified: new Date(post.date),
    changeFrequency: 'yearly' as const,
    priority: 0.6,
  }))

  return [...staticEntries, ...newsEntries]
}
