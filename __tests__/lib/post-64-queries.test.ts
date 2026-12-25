import { legacyPostPath } from '@/lib/post-64-queries'
import shortlinks from '@/data/post-64/shortlinks.json'
import categories from '@/data/post-64/category-queries.json'
import pages from '@/data/post-64/pages.json'
import { archives } from '@/lib/post-64-archives'

const root = process.env.NEXT_PUBLIC_BASE_PATH
const topicPages = archives
  .map((archive) => archive.path)
  .filter((path) => path.startsWith('/topics/') && path.includes('/page/'))

afterEach(() => {
  if (root === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH
  else process.env.NEXT_PUBLIC_BASE_PATH = root
})

test.each(['', '/FFC-EX-americanlegionpost64.org'])('public WP query links on %s', (base) => {
  process.env.NEXT_PUBLIC_BASE_PATH = base
  const destinations = new Set([
    ...pages.map((page) => page.path),
    ...archives.map((group) => group.path),
    '/who-we-are/',
    '/who-we-are/our-organization/',
  ])
  expect(Object.keys(shortlinks)).toHaveLength(118)
  expect(Object.keys(categories)).toHaveLength(27)
  for (const [id, path] of Object.entries(shortlinks)) {
    expect(destinations.has(path)).toBe(true)
    expect(legacyPostPath('?p=' + id, '')).toBe(base + path)
    expect(legacyPostPath('?page_id=' + id + '&src=old&src=new', '#news')).toBe(
      base + path + '?src=old&src=new#news'
    )
    if (path.startsWith('/project/')) {
      expect(legacyPostPath('?ref=x&post_type=project&p=' + id, '#a')).toBe(
        base + path + '?ref=x#a'
      )
    }
  }
  for (const [slug, path] of Object.entries(categories)) {
    expect(destinations.has(path)).toBe(true)
    expect(legacyPostPath('?category_name=' + slug, '')).toBe(base + path)
  }
})

test('unknown IDs, conflicting inputs and arbitrary targets never redirect', () => {
  for (const query of [
    '',
    '?p=0',
    '?p=68&p=1051',
    '?p=68&page_id=68',
    '?p=1051&post_type=project',
    '?p=__proto__',
    '?category_name=constructor',
    '?category_name=//example.com',
    '?page_id=https://example.org',
    '?url=https://example.net',
  ]) {
    expect(legacyPostPath(query, '')).toBeNull()
  }
})

test('archive pages preserve every item once with working older and newer links', () => {
  expect(archives.filter((page) => page.path.includes('/page/'))).toHaveLength(18)
  for (const page of archives) {
    expect(page.members.length).toBeGreaterThan(0)
    expect(page.members.length).toBeLessThanOrEqual(8)
    if (page.older) expect(archives.find((p) => p.path === page.older)?.newer).toBe(page.path)
    if (page.newer) expect(archives.find((p) => p.path === page.newer)?.older).toBe(page.path)
  }
})

test.each(['', '/FFC-EX-americanlegionpost64.org'])(
  'paged WordPress category links open the matching archive page on %s',
  (base) => {
    process.env.NEXT_PUBLIC_BASE_PATH = base
    const open = (query: string, hash = '') => legacyPostPath(query, hash, topicPages)
    // Page one is the category itself; page two is its second archive page.
    expect(open('?category_name=2023&paged=1')).toBe(base + '/topics/2023/')
    expect(open('?category_name=2023&paged=2')).toBe(base + '/topics/2023/page/2/')
    expect(open('?ref=a&category_name=2023&paged=2&utm_source=b', '#main')).toBe(
      base + '/topics/2023/page/2/?ref=a&utm_source=b#main'
    )
    // Every later topic page can be reached from its category name.
    expect(topicPages).toHaveLength(10)
    for (const page of topicPages) {
      const [, path, number] = page.match(/^(.*\/)page\/(\d+)\/$/)!
      const slug = Object.keys(categories).find(
        (name) => categories[name as keyof typeof categories] === path
      )
      expect(open('?category_name=' + slug + '&paged=' + number)).toBe(base + page)
    }
    // Values WordPress has no page for open the category's first page, keeping
    // the unrelated parameters and dropping the page number.
    for (const paged of [
      '0',
      '-1',
      '02',
      '2.5',
      'two',
      '',
      '3',
      '99999999999999999999',
      '2&paged=2',
    ]) {
      expect(open('?category_name=2023&paged=' + paged + '&ref=a')).toBe(
        base + '/topics/2023/?ref=a'
      )
    }
    expect(open('?category_name=2019&paged=2')).toBe(base + '/topics/2019/')
    // Without the list of archive pages, a page number is never trusted.
    expect(legacyPostPath('?category_name=2023&paged=2', '')).toBe(base + '/topics/2023/')
  }
)
