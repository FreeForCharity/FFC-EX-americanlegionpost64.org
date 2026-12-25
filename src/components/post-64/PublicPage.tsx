import { previewImages } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { assetPath } from '@/lib/assetPath'
import pages from '@/data/post-64/pages.json'
import titles from '@/data/post-64/titles.json'
import { getUpcomingEvents } from '@/data/events'
import { readArticle, usedCssHref } from '@/lib/post-64-articles'
import { CarouselControls } from './CarouselControls'
import { PublishedEvents } from './PublishedEvents'
import { WordPressForms } from './WordPressForms'
import { Newsletter } from './Newsletter'
import { postFonts } from './PostFonts'
import styles from './PublicPage.module.css'

const archive = '/newsroom/ahwatukee-post-64-press-releases-and-blogs/'

// The live theme footer drops its menu links and copyright line on posts,
// projects, archives and these listings, and shows only three links on the
// short-footer pages (measured 2026-12-16).
const entryFooter = ['/spring-fling/', archive]
const shortFooter = new Set([
  '/american-legion-post-honor-guard-and-color-guard/',
  '/how-we-can-help/post-resources/',
  '/how-we-can-help/post-resources/post-64s-list-of-financial-resources/',
  '/support-veterans/peter-h-meier/',
  '/home/privacy-policy/ada-compliance/',
  '/home/privacy-policy/data-collection-data-usage/',
  '/home/privacy-policy/we-dont-share-your-information/',
  '/memorial-wall/',
])

export function footerClass(path: string, kind?: string) {
  if (kind === 'post' || kind === 'project' || kind === 'archive') return 'post-footer-entry'
  if (entryFooter.some((start) => path.startsWith(start))) return 'post-footer-entry'
  return shortFooter.has(path) ? 'post-footer-short' : ''
}

// Every page shows the theme's 18px navy base text once the live site has
// finished loading (see PublicPage.module.css); this listing page is the
// one exception, measured 2026-12-16.
export function bodyClass(path: string) {
  if (path === archive + 'page/2/') return 'post-body-serif'
  return ''
}

// Browser titles exactly as the live site served them on 2026-12-16, keyed by
// path. Two live suffixes change by themselves and are left out: the current
// month on author archives and a refresh date after the term number on tag
// archives.
export function wordpressTitle(path: string, fallback: string) {
  return (titles as Record<string, string>)[path] ?? fallback
}

// The WordPress post ID a page's forms were embedded in, from its body classes.
export function wordpressPostId(classes: string) {
  return (/\b(?:page-id|postid)-(\d+)\b/.exec(classes) ?? [])[1] ?? '0'
}

function findPage(path: string) {
  const item = pages.find((page) => page.path === path)
  if (!item) notFound()
  return item
}

export function pageMetadata(path: string): Metadata {
  const { title, description, kind } = findPage(path)
  return {
    title: { absolute: wordpressTitle(path, title + ' | Ahwatukee American Legion') },
    description: description || title,
    alternates: { canonical: path },
    twitter: { card: 'summary_large_image', images: previewImages(path).slice(0, 1) },
    openGraph: {
      images: previewImages(path),
      title,
      description: description || title,
      url: path,
      type: kind === 'post' ? 'article' : 'website',
    },
  }
}

export function Archive() {
  const articles = pages
    .filter(({ kind }) => kind === 'post')
    .sort((a, b) => b.date.localeCompare(a.date))
  return (
    <section className={styles.appendix} aria-labelledby="post-archive">
      <h2 id="post-archive">Post 64 news archive</h2>
      <ul>
        {articles.map((article) => (
          <li key={article.path}>
            {article.date && <time dateTime={article.date}>{article.date.slice(0, 10)} </time>}
            <Link href={article.path} prefetch={false}>
              {article.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PublicPage({ path }: { path: string }) {
  const page = findPage(path)
  // The export marks where each post's body ends; live has the newsletter
  // pop-up's bottom trigger there.
  const article = readArticle(page.id).replace(
    '<!-- end-post-body -->',
    '<span class="et_bloom_bottom_trigger"></span>'
  )
  const usedCss = usedCssHref(page.id)
  return (
    <main className={postFonts + ' ' + styles.page}>
      {usedCss && <link rel="stylesheet" href={usedCss} />}
      <link rel="stylesheet" href={assetPath('/post-64/divi-modules.min.css')} />
      <link rel="stylesheet" href={assetPath('/post-64/layout.min.css')} />
      <link rel="stylesheet" href={assetPath('/post-64/' + page.id + '.min.css')} />
      <div
        className={[
          'post-source page-' + page.id,
          bodyClass(path),
          footerClass(path, page.kind),
          page.classes,
        ].join(' ')}
      >
        <div id="page-container">
          <div id="et-main-area" dangerouslySetInnerHTML={{ __html: article }} />
          {/et_pb_slides|post-gallery-items/.test(article) && <CarouselControls key={page.id} />}
          {article.includes('data-wordpress-form=') && (
            <WordPressForms key={page.id} pageId={wordpressPostId(page.classes)} />
          )}
        </div>
      </div>
      {path === '/project/post-64-calendar/' && (
        <section className={styles.appendix}>
          <h2>Upcoming events in Arizona time</h2>
          <PublishedEvents initial={getUpcomingEvents()} />
        </section>
      )}
      <Newsletter path={path} />
    </main>
  )
}
