import { socialMetadata } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import { newsPosts } from '@/data/news'
import { archives } from '@/lib/post-64-archives'
import pages from '@/data/post-64/pages.json'
import { PostLink } from '@/components/post-64/PostLink'
import { PageHeader, PageBody } from '@/components/ui/page-shell'
import { postInfo } from '@/lib/post-info'

export const metadata: Metadata = {
  title: 'Sitemap',
  description: 'Human-readable sitemap for the American Legion Post 64 website.',
  alternates: { canonical: '/sitemap/' },
  ...socialMetadata('/sitemap/', '/'),
}

interface LinkItem {
  label: string
  href: string
  description?: string
  external?: boolean
  note?: string
}

const groups: { title: string; items: LinkItem[] }[] = [
  {
    title: 'Main Pages',
    items: [
      { label: 'Home', href: '/', description: 'Welcome and quick links.' },
      {
        label: 'About Post 64',
        href: '/about',
        description: 'Our mission, the Four Pillars, and where we meet.',
      },
      {
        label: 'Who We Are',
        href: '/who-we-are/',
      },
      {
        label: 'Our Mission',
        href: '/who-we-are/our-mission',
        description: 'How Post 64 supports veterans and their families in Ahwatukee.',
      },
      {
        label: 'Our Organization',
        href: '/who-we-are/our-organization',
        description: 'Post 64’s roots in Ahwatukee, local projects and sister post in Guadalupe.',
      },
      {
        label: 'Leadership',
        href: '/leadership',
        description: 'Commander, VSO, and post officers.',
      },
      {
        label: 'History',
        href: '/history',
        description: 'The American Legion since 1919, and Post 64 in Ahwatukee.',
      },
      {
        label: 'Newsroom',
        href: '/news',
        description: 'Event recaps, member reflections, and Post updates.',
      },
      {
        label: 'Events Calendar',
        href: '/calendar',
        description: 'Upcoming meetings, social mixers, ceremonies, and service days.',
      },
      {
        label: 'Newsletter Sign-Up',
        href: '/newsletter',
        description: 'Subscribe to the Post 64 monthly newsletter.',
      },
      {
        label: 'Contact',
        href: '/contact',
        description: 'Email or call Post 64 leadership directly.',
      },
      {
        label: 'Members',
        href: '/members',
        description: 'Sign in, renew, or join through the national myLegion portal.',
      },
      {
        label: 'Donate & Support',
        href: '/donate',
        description: 'Check, in-kind, and planned giving information.',
      },
    ],
  },
  {
    title: 'Post 64 pages and archive',
    items: pages
      .filter(({ path }) => !['/', '/who-we-are/our-mission/'].includes(path))
      .map(({ title, path }) => ({ label: title, href: path })),
  },
  {
    title: 'News summaries',
    items: newsPosts.map((post) => ({ label: post.title, href: '/news/' + post.slug + '/' })),
  },
  {
    title: 'Topics and authors',
    items: archives.map(({ title, path }) => {
      const section = path.split('/')[1]
      const kind = {
        topics: 'Topic',
        tag: 'Tag',
        author: 'Author',
        project_category: 'Project category',
      }[section]
      return { label: kind + ' · ' + title, href: path }
    }),
  },
  {
    title: 'Legal & Accessibility',
    items: [
      { label: 'ADA Compliance', href: '/ada-compliance' },
      { label: 'Privacy Policy', href: '/privacy-policy' },
      { label: 'Cookie Policy', href: '/cookie-policy/' },
      { label: 'Terms of Service', href: '/terms-of-service/' },
      { label: 'Sitemap (this page)', href: '/sitemap' },
    ],
  },
  {
    title: 'External Resources',
    items: [
      {
        label: 'The American Legion (national)',
        href: postInfo.externalLinks.nationalLegion,
        external: true,
      },
      {
        label: 'Be the One Suicide-Prevention Campaign',
        href: postInfo.externalLinks.beTheOne,
        external: true,
      },
      {
        label: 'myLegion Member Portal',
        href: 'https://mylegion.org/',
        external: true,
      },
      {
        label: 'Join the American Legion',
        href: 'https://www.legion.org/join',
        external: true,
      },
    ],
  },
]

export default function SitemapPage() {
  return (
    <main>
      <PageHeader
        eyebrow="Find Your Way"
        title="Sitemap"
        intro="Every page on this site, in one place. If you can’t find what you’re looking for, please contact us."
      />
      <PageBody>
        {groups.map((g) => (
          <section key={g.title} aria-labelledby={`group-${g.title.replace(/\s+/g, '-')}`}>
            <h2
              id={`group-${g.title.replace(/\s+/g, '-')}`}
              className="text-2xl md:text-3xl font-bold text-[#0a2647]"
            >
              {g.title}
            </h2>
            <ul className="list-none p-0 space-y-3">
              {g.items.map((item) => (
                <li key={item.href} className="border-l-4 border-[#c8a04a] pl-4 py-1">
                  {item.external ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#b71c1c] font-bold hover:underline"
                    >
                      {item.label} ↗
                    </a>
                  ) : (
                    <PostLink href={item.href} className="text-[#b71c1c] font-bold hover:underline">
                      {item.label}
                    </PostLink>
                  )}
                  {item.description ? (
                    <p className="text-sm text-gray-700 mt-1">{item.description}</p>
                  ) : null}
                  {item.note ? (
                    <p className="text-xs text-gray-500 italic mt-1">{item.note}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </PageBody>
    </main>
  )
}
