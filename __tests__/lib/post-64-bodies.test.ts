import { archives } from '@/lib/post-64-archives'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  modulesCssHref,
  readArticle,
  readArchiveEntry,
  readArchiveSidebar,
  usedCssHref,
} from '@/lib/post-64-articles'
import pages from '@/data/post-64/pages.json'

const sources = pages.filter(({ kind }) => kind === 'post' || kind === 'project')

function fragment(html: string) {
  const node = document.createElement('template')
  node.innerHTML = html
  return node.content
}

test('all archive bodies match their reviewed articles without a second page shell', () => {
  const images = (el: ParentNode) =>
    Array.from(el.querySelectorAll('img'), (image) => [image.getAttribute('src'), image.alt])
  const links = (el: ParentNode) =>
    Array.from(el.querySelectorAll('a'), (link) => link.getAttribute('href'))
  const empty: string[] = []
  const catalog = new Map<string, string[]>()

  for (const { id, path } of sources) {
    const original = fragment(readArticle(id)).querySelector('article > .entry-content')!
    const { post, body } = readArchiveEntry(id)
    const inline = fragment(body)
    expect(inline.textContent?.trim()).toBe(original.textContent?.trim())
    expect(images(inline)).toEqual(images(original))
    for (const photo of inline.querySelectorAll('img')) {
      expect(photo.width).toBeGreaterThan(0)
      expect(photo.height).toBeGreaterThan(0)
      expect(photo.style.width).toBe(photo.width + 'px')
    }
    expect(links(inline)).toEqual(
      links(original).map((link) =>
        link?.startsWith('#') ? '#' + post + '-' + link.slice(1) : link
      )
    )
    expect(
      inline.querySelector(
        '#main-content, #sidebar, .post-meta, h1, h2, script, form, img:not([loading="lazy"])'
      )
    ).toBeNull()
    if (!inline.textContent?.trim() && !inline.querySelector('img, iframe')) empty.push(path)
    const ids = Array.from(inline.querySelectorAll('[id]'), (node) => node.id)
    for (const link of inline.querySelectorAll('a[href^="#"]')) {
      expect(ids).toContain(link.getAttribute('href')!.slice(1))
    }
    catalog.set(path, [post, post + '-title', ...ids])
  }

  expect(catalog.size).toBe(72)
  // WordPress has two empty layouts and one mixer with only Divi sample content.
  expect(empty.sort()).toEqual([
    '/project/post-history/',
    '/run-for-the-fallen/',
    '/veteran-social-mixer-09-2023/',
  ])
  for (const { members } of archives) {
    const ids = members.flatMap((path) => catalog.get(path)!)
    expect(new Set(ids).size).toBe(ids.length)
  }
})

test('only marked article bodies can be reused by an index', () => {
  expect(() => readArchiveEntry('blog-sidebar')).toThrow(/archive body/)
  expect(() => readArchiveEntry('../pages')).toThrow(/filename/)
})

test('each repeated public notice retains the same accessible text as its original', () => {
  const news = 'newsroom--ahwatukee-post-64-press-releases-and-blogs--page--5'
  const service = 'what-we-do--in-ahwatukee'
  const priorities = 'what-we-do--legislative-priorities'
  const groups = [
    {
      label: 'through Buddy Checks',
      credit: '[Historical contact details omitted.]',
      pages: ['press-release-buddy-check-program', 'somebody-cares', news],
    },
    {
      label: 'Adopt-A-Street effort',
      credit: 'the City of Phoenix and the photograph to Steve Smull',
      pages: [service, 'project--quaterly-phoenix-street-cleaning', priorities],
    },
    {
      label: 'Vet-Togethers flyer, 2025',
      credit: '3:30 to 7 p.m.',
      pages: ['membership--meet-our-members', service, priorities],
    },
  ]

  for (const group of groups) {
    const original = fragment(readArticle(group.pages[0]))
    const primary = Array.from(original.querySelectorAll('details.post-transcript')).find((el) =>
      el.querySelector('summary')?.textContent?.includes(group.label)
    )!
    expect(primary.textContent).toContain(group.credit)
    const image = primary.previousElementSibling!.querySelector('img')!.getAttribute('src')!
    for (const id of group.pages) {
      const scans = fragment(readArticle(id)).querySelectorAll(
        '.et_pb_image img[src="' + image + '"]'
      )
      expect(scans).toHaveLength(id === news ? 2 : 1)
      for (const scan of scans) {
        const details = scan.closest('.et_pb_image')!.nextElementSibling!
        expect(details.outerHTML).toBe(primary.outerHTML)
      }
    }
  }
})

test('full-size scans carry their original text beside the same image', () => {
  const news = 'newsroom--ahwatukee-post-64-press-releases-and-blogs'
  const recruitment = 'membership--membership-types--join-today'
  const image = (block: Element) => block.previousElementSibling?.querySelector('img')
  const notices = (id: string) =>
    Array.from(fragment(readArticle(id)).querySelectorAll('details.post-transcript'))
  const originals = new Map<string, Element[]>()
  const compare = (block: Element, source: string) => {
    const scan = image(block)!
    expect(scan.alt).toBeTruthy()
    expect(scan.closest('a')).toBeNull()
    if (!originals.has(source)) originals.set(source, notices(source))
    const original = originals.get(source)!.find((item) => image(item)?.src === scan.src)
    expect(block.outerHTML).toBe(original?.outerHTML)
  }

  // The article link identifies the primary copy, even when the same picture
  // also appears in a linked thumbnail. Only full notices get a disclosure.
  for (const [i, count] of [2, 1, 6, 3, 3, 4, 0].entries()) {
    const copies = notices(i ? news + '--page--' + (i + 1) : news)
    expect(copies).toHaveLength(count)
    for (const copy of copies) {
      const link = copy.closest('article')!.querySelector('h2.entry-title a')!
      const source = sources.find(({ path }) => link.getAttribute('href')?.endsWith(path))!
      compare(copy, source.id)
    }
  }
  const newsroom = notices('newsroom')
  expect(newsroom).toHaveLength(2)
  for (const copy of newsroom) compare(copy, 'newsroom--post-64-in-the-news')
  const primaryFlyer = image(notices(recruitment)[0])!
  for (const id of ['home', 'what-we-do--legislative-priorities']) {
    const flyer = notices(id).filter((detail) => image(detail)?.src === primaryFlyer.src)
    expect(flyer).toHaveLength(1)
    compare(flyer[0], recruitment)
  }
})

test('the community gallery label and both image descriptions quote the sticker', () => {
  for (const id of [
    'community-engagement-brandon-riggs',
    'newsroom--ahwatukee-post-64-press-releases-and-blogs--page--3',
  ]) {
    const article = fragment(readArticle(id))
    const link = article.querySelector('a[href$="/2024/05/IMG_2948.jpg"]')!
    expect(link.getAttribute('aria-label')).toContain('“Smiles win!”')
    expect(link.querySelector('img')!.alt).toContain('“Smiles win!”')
    expect(article.querySelectorAll('img[alt*="“Smiles win!”"]')).toHaveLength(2)
  }
})

test('the sidebar identifies the current category and retains the published count', () => {
  for (const { path } of archives) {
    const menu = fragment(readArchiveSidebar(path))
    const current = menu.querySelectorAll('a[aria-current]')
    const title = menu.querySelector('summary')!
    expect(menu.querySelectorAll('details > ul > li > a')).toHaveLength(26)
    expect(menu.querySelectorAll('ul ul a')).toHaveLength(
      path.startsWith('/topics/community-events/') ? 1 : 0
    )
    if (!path.startsWith('/topics/')) {
      expect(current).toHaveLength(0)
      expect(title.textContent).toBe('Select Category')
      continue
    }
    const base = path.replace(/\/page\/\d+\/$/, '/')
    const group = archives.find((g) => g.path === base)!
    const count = archives
      .filter((g) => g.path.replace(/\/page\/\d+\/$/, '/') === base)
      .reduce((n, g) => n + g.members.length, 0)
    expect(current).toHaveLength(1)
    expect(current[0].getAttribute('href')?.endsWith(base)).toBe(true)
    expect(current[0].getAttribute('aria-current')).toBe(base === path ? 'page' : 'true')
    expect(current[0].textContent).toBe(group.title + ' (' + count + ')')
    expect(title.textContent).toBe('Select Category — ' + current[0].textContent)
  }
})

test('section navigation, generic actions and image overlays have an accessible source', () => {
  const subjects = [
    'how-we-can-help--national-resources--national-american-legion-advocacy',
    'how-we-can-help--national-resources--national-emergency-fund',
  ]
  const links = subjects.flatMap((id) =>
    Array.from(fragment(readArticle(id)).querySelectorAll('a')).filter((a) =>
      /^(Learn More|View Program|View Organization)$/.test(a.textContent!.trim())
    )
  )
  expect(links).toHaveLength(11)
  const targets = new Map<string, string>()
  for (const link of links) {
    const label = link.getAttribute('aria-label')!
    expect(label.startsWith(link.textContent!)).toBe(true)
    const target = link.getAttribute('href')!
    if (targets.has(label)) expect(targets.get(label)).toBe(target)
    targets.set(label, target)
  }
  expect(targets.size).toBe(10)

  let decorative = 0
  for (const { id } of pages) {
    const article = readArticle(id)
    expect(article).not.toMatch(/[\ue000-\uf8ff]|aria-label="\s*"/u)
    const overlays = article.match(/<span class="et_overlay"[^>]*>/g) ?? []
    for (const overlay of overlays) expect(overlay).toContain('aria-hidden="true"')
    decorative += overlays.length
  }
  expect(decorative).toBe(48)
})

test('original clauses and VA steps have a single ordered level', () => {
  const benefits = 'how-we-can-help--benefits-from-the-department-of-veterans-affairs'
  const national = 'how-we-can-help--national-resources--'
  for (const [id, counts] of [
    ['home--privacy-policy--terms-conditions', [18, 4, 6]],
    [benefits, Array(8).fill(4)],
    [national + 'national-emergency-fund', [3, 5, 5]],
    [national + 'national-american-legion-advocacy', [5]],
  ] as const) {
    const article = fragment(readArticle(id))
    expect(article.querySelectorAll('ol > li > ul, ol > li > ol')).toHaveLength(0)
    expect(Array.from(article.querySelectorAll('ol'), (el) => el.children.length)).toEqual(counts)
  }
})

test('only links with no surrounding text are marked to keep the plain WordPress look', () => {
  const mission = fragment(readArticle('who-we-are--our-mission'))
  const standalone = Array.from(mission.querySelectorAll('[data-link-only]'))
  expect(standalone.length).toBeGreaterThan(0)
  for (const block of standalone) {
    const links = block.querySelectorAll('a')
    expect(links).toHaveLength(1)
    expect(block.textContent?.trim()).toBe(links[0].textContent?.trim())
  }
  expect(Array.from(standalone, (block) => block.textContent?.trim()).filter(Boolean)).toEqual(
    expect.arrayContaining(['Member Directory', 'Terms & Conditions'])
  )
  const contact = fragment(readArticle('who-we-are--contact-us'))
  expect(
    contact.querySelector(
      '[data-zeffy-form="contact"] a[href="https://www.zeffy.com/en-US/organizations/american-legion-23"]'
    )
  ).not.toBeNull()
  expect(contact.querySelector('h3 a[href="mailto:Admin@AmericanLegionPost64.org"]')).not.toBeNull()
})

function checkLocal(directory: string, rules: string) {
  expect(rules.split('{').length).toBe(rules.split('}').length)
  // No theme-builder header/footer modules, WordPress-only wrappers or remote files.
  expect(rules).not.toMatch(/_tb_|#et-boc|https?:/)
  expect(rules.replace(/url\("media\/[^"]+"\)/g, '')).not.toMatch(/url\(/)
  for (const [, file] of rules.matchAll(/url\("media\/([^"]+)"\)/g)) {
    expect(existsSync(join(directory, 'media', file))).toBe(true)
  }
}

test('each WordPress used-CSS sheet is scoped to one page body and loaded only there', () => {
  const directory = join(process.cwd(), 'public/post-64')
  const sheets = readdirSync(directory).filter(
    (name) => name.endsWith('.used.min.css') && !name.startsWith('archive-')
  )
  expect(sheets.length).toBeGreaterThan(0)
  for (const name of sheets) {
    const id = name.replace('.used.min.css', '')
    expect(pages.some((page) => page.id === id)).toBe(true)
    expect(usedCssHref(id)).toBe('/post-64/' + name)
    const css = readFileSync(join(directory, name), 'utf8')
    const rules = css.slice(css.indexOf('@scope'))
    expect(rules.startsWith('@scope (.post-source.page-' + id + '){')).toBe(true)
    expect(rules.match(/@scope/g)).toHaveLength(1)
    checkLocal(directory, rules)
  }
  expect(usedCssHref('home')).toBeNull()
  expect(usedCssHref('../layout')).toBeNull()
})

test("each archive page's used-CSS sheet scopes WordPress's rules to the posts it lists", () => {
  const directory = join(process.cwd(), 'public/post-64')
  const sheets = readdirSync(directory).filter(
    (name) => name.startsWith('archive-') && name.endsWith('.used.min.css')
  )
  const id = (path: string) => 'archive-' + path.slice(1, -1).replaceAll('/', '--')
  expect(sheets.sort()).toEqual(archives.map(({ path }) => id(path) + '.used.min.css').sort())
  for (const group of archives) {
    expect(usedCssHref(id(group.path))).toBe('/post-64/' + id(group.path) + '.used.min.css')
    const posts = group.members.map(
      (path) => '#' + readArchiveEntry(pages.find((page) => page.path === path)!.id).post
    )
    const css = readFileSync(join(directory, id(group.path) + '.used.min.css'), 'utf8')
    const rules = css.slice(css.indexOf('@scope'))
    const roots = Array.from(rules.matchAll(/@scope \(([^)]+)\)\{/g), (match) => match[1])
    expect(roots).toContain('.post-index-entry')
    for (const root of roots) {
      expect([...posts, '.post-index-entry']).toContain(root)
    }
    checkLocal(directory, rules)
  }
})

test("each archive page's module sheet scopes WordPress's archive design to the posts it lists", () => {
  const directory = join(process.cwd(), 'public/post-64')
  const sheets = readdirSync(directory).filter((name) => name.endsWith('.modules.min.css'))
  const id = (path: string) => 'archive-' + path.slice(1, -1).replaceAll('/', '--')
  expect(sheets.sort()).toEqual(archives.map(({ path }) => id(path) + '.modules.min.css').sort())
  for (const group of archives) {
    expect(modulesCssHref(id(group.path))).toBe('/post-64/' + id(group.path) + '.modules.min.css')
    const posts = group.members.map(
      (path) => '#' + readArchiveEntry(pages.find((page) => page.path === path)!.id).post
    )
    const css = readFileSync(join(directory, id(group.path) + '.modules.min.css'), 'utf8')
    const rules = css.slice(css.indexOf('@scope'))
    const roots = Array.from(rules.matchAll(/@scope \(([^)]+)\)\{/g), (match) => match[1])
    // Every listed post is styled here, since the archive no longer loads its own sheet.
    expect([...new Set(roots)].sort()).toEqual([...new Set(posts)].sort())
    checkLocal(directory, rules)
  }
  expect(modulesCssHref('home')).toBeNull()
  expect(modulesCssHref('../layout')).toBeNull()
})

test('the listings repeat each post’s own contact section, as on WordPress', () => {
  // How many of each listing's posts carry it (checked 2026-12-22).
  const listing = 'newsroom--ahwatukee-post-64-press-releases-and-blogs'
  const counts = [5, 3, 7, 3, 2, 3, 0]
  counts.forEach((count, index) => {
    const id = index ? listing + '--page--' + (index + 1) : listing
    const sections = [...fragment(readArticle(id)).querySelectorAll('article .et_pb_section')]
    expect([
      id,
      sections.filter((section) => /or call our VSO/.test(section.textContent!)).length,
    ]).toEqual([id, count])
  })
})

test('the two published visitor comments are kept, and no other post claims one', () => {
  const comments: Record<string, string> = {
    'community-engagement-brandon-riggs': '1 Comment Tony Riggs on 2024-05-30 at 19:43 Awesome!!',
    'veteran-social-mixer-01-2024': '1 Comment David on 2024-02-17 at 23:05 What a great event!',
  }
  for (const { id, kind } of pages) {
    if (kind !== 'post') continue
    const post = fragment(readArticle(id))
    const count = post.querySelector('.post-meta .comments-number')
    const section = post.querySelector('#comment-wrap')
    if (!comments[id]) {
      expect([id, count?.textContent ?? '0 comments', section]).toEqual([id, '0 comments', null])
      continue
    }
    expect(count!.querySelector('a')!.getAttribute('href')).toBe('#comments')
    expect(section!.textContent!.replace(/\s+/g, ' ').trim()).toBe(comments[id])
  }
})
