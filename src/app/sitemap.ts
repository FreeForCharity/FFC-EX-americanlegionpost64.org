import type { MetadataRoute } from 'next'
import { archives } from '@/lib/post-64-archives'
import pages from '@/data/post-64/pages.json'
import { newsPosts } from '@/data/news'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://americanlegionpost64.org'
  const now = new Date()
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
  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((path) => ({
    url: `${baseUrl}${path.endsWith('/') ? path : path + '/'}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: path === '/' ? 1 : 0.7,
  }))

  const newsEntries: MetadataRoute.Sitemap = newsPosts.map((post) => ({
    url: `${baseUrl}/news/${post.slug}/`,
    lastModified: new Date(post.date),
    changeFrequency: 'yearly' as const,
    priority: 0.6,
  }))

  return [...staticEntries, ...newsEntries]
}
