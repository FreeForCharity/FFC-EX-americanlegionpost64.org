import { Fragment } from 'react'
import Link from 'next/link'
import originals from '@/data/post-64/archive-entries.json'
import pages from '@/data/post-64/pages.json'
import { assetPath } from '@/lib/assetPath'
import type { PostArchive } from '@/lib/post-64-archives'
import { readArchiveEntry, readArchiveSidebar } from '@/lib/post-64-articles'
import { CarouselControls } from './CarouselControls'
import { WordPressForms } from './WordPressForms'
import { Newsletter } from './Newsletter'
import { postFonts } from './PostFonts'
import styles from './PublicPage.module.css'
import { bodyClass, footerClass } from './PublicPage'

interface Entry {
  title: string
  author: string
  authorPath: string
  published: string
  topics?: { title: string; path: string }[]
  comments?: string
  image?: {
    src: string
    alt: string
    width: number
    height: number
    // The size live serves when it isn't WordPress's crop of this file (see thumbnail).
    thumbnail?: { width: number; height: number }
  }
}

const entries: Record<string, Entry> = originals
const catalog = new Map(pages.map((page) => [page.path, page]))

function member(path: string) {
  const page = catalog.get(path)
  if (!page || !entries[path]) throw new Error('Missing archive entry: ' + path)
  return { ...readArchiveEntry(page.id), page, entry: entries[path] }
}

// Divi lists each post with WordPress's 1080×675 hard-cropped thumbnail, scaled to
// the column's full width (smaller ones too). The export keeps the full photo, so it
// is cropped the same way here, centered (WordPress's image_resize_dimensions with
// crop). Seven photos from the Post's newer media library are served at another
// size; their entries carry the size live served, measured 2026-12-17.
function thumbnail({ width, height, thumbnail }: NonNullable<Entry['image']>) {
  return thumbnail ?? { width: Math.min(1080, width), height: Math.min(675, height) }
}

function Article({ item }: { item: ReturnType<typeof member> }) {
  const { post, body, page, entry } = item
  const { image } = entry
  const shown = image && thumbnail(image)
  return (
    <article
      id={post}
      className={'et_pb_post post-index-entry post-source page-' + page.id}
      aria-labelledby={post + '-title'}
    >
      <Link href={page.path} prefetch={false} className="entry-featured-image-url">
        {image && shown && (
          <img
            src={assetPath(image.src)}
            alt={image.alt}
            width={shown.width}
            height={shown.height}
            loading="lazy"
            style={{
              width: '100%',
              aspectRatio: shown.width + ' / ' + shown.height,
              objectFit: 'cover',
            }}
          />
        )}
        <h2 id={post + '-title'} className="entry-title">
          {entry.title}
        </h2>
      </Link>
      <p className="post-meta">
        by{' '}
        <Link rel="author" prefetch={false} href={entry.authorPath}>
          {entry.author}
        </Link>
        {' | '}
        <time dateTime={page.date.slice(0, 10)}>{entry.published}</time>
        {entry.topics?.map(({ path, title }, index) => (
          <Fragment key={path}>
            {index === 0 ? ' | ' : ', '}
            <Link href={path} prefetch={false}>
              {title}
            </Link>
          </Fragment>
        ))}
        {entry.comments && (
          <span>
            {' | '}
            {entry.comments}
          </span>
        )}
      </p>
      <div className="entry-content" dangerouslySetInnerHTML={{ __html: body }} />
      {/* As on live, the newsletter's bottom trigger ends each archive entry. */}
      <span className="et_bloom_bottom_trigger" />
    </article>
  )
}

// WordPress publishes the bodies inline, including on author and project pages.
// Each article reuses its own scoped CSS and the same reviewed snapshot as its permalink.
export function ArchiveEntries({ group }: { group: PostArchive }) {
  const items = group.members.map(member)
  const isProject = group.path.startsWith('/project_category/')
  const tracks = items.some(({ body }) => /et_pb_slides|post-gallery-items/.test(body))
  const forms = items.some(({ body }) => body.includes('data-wordpress-form='))
  return (
    <main
      data-project-index={isProject || undefined}
      className={postFonts + ' ' + styles.page + ' ' + styles.index}
    >
      <link rel="stylesheet" href={assetPath('/post-64/divi-modules.min.css')} />
      <link rel="stylesheet" href={assetPath('/post-64/layout.min.css')} />
      {items.map(({ page }) => (
        <link key={page.id} rel="stylesheet" href={assetPath('/post-64/' + page.id + '.min.css')} />
      ))}
      <div
        className={
          'post-source ' +
          bodyClass(group.path) +
          ' ' +
          footerClass(group.path, 'archive') +
          ' et_pb_gutters3 et_pb_pagebuilder_layout et_left_sidebar et_divi_theme et-db'
        }
      >
        <div id="page-container">
          <div id="et-main-area">
            <div id="main-content">
              <h1 className="post-accessible-title" id="post-archive">
                {group.title}
              </h1>
              <div className="container">
                <div id="content-area" className="clearfix">
                  <div id="left-area">
                    {items.map((item) => (
                      <Article key={item.post} item={item} />
                    ))}
                    {(group.newer || group.older) && (
                      <nav aria-label="Archive pages" className={styles.archivePages}>
                        {group.older && <Link href={group.older}>« Older Entries</Link>}
                        {group.newer && <Link href={group.newer}>Newer Entries »</Link>}
                      </nav>
                    )}
                  </div>
                  <aside
                    id="sidebar"
                    aria-labelledby="post-blog-title"
                    dangerouslySetInnerHTML={{ __html: readArchiveSidebar(group.path) }}
                  />
                </div>
              </div>
            </div>
            {tracks && <CarouselControls key={group.path} />}
            {forms && <WordPressForms key={group.path} pageId="0" />}
          </div>
        </div>
      </div>
      <Newsletter path={group.path} />
    </main>
  )
}
