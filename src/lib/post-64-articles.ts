import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaultTreeAdapter, html, parseFragment, type DefaultTreeAdapterMap } from 'parse5'
import { assetPath } from '@/lib/assetPath'
import { loadZeffyCampaigns, withZeffyForms } from '@/lib/post-64-zeffy'

// WordPress also serves each page's per-page "used CSS" ahead of every other
// stylesheet, and some of its rules are missing from the page's module design.
// Pages that show such rules carry them in <id>.used.min.css.
export function usedCssHref(id: string) {
  return sheetHref(id, '.used.min.css')
}

// On an archive, WordPress styles the listed posts with one module design for
// the whole page instead of each post's own (row 36). archive-<path>.modules.min.css
// carries it, scoped to each entry; colours stay as in the post's own sheet.
export function modulesCssHref(id: string) {
  return sheetHref(id, '.modules.min.css')
}

function sheetHref(id: string, suffix: string) {
  if (!/^[a-z0-9_-]+$/.test(id)) return null
  const file = '/post-64/' + id + suffix
  return existsSync(join(process.cwd(), 'public', file)) ? assetPath(file) : null
}

// Frozen public article bodies only. There is no CMS; the one runtime piece is
// the Post's WordPress forms, which WordPressForms.tsx renders into their inert
// data-wordpress-form placeholders, unless zeffy-campaigns.json names the Post's
// Zeffy for that form (post-64-zeffy.ts). Reject active content even if a
// future snapshot includes it by mistake.
export function readArticle(id: string) {
  if (!/^[a-z0-9_-]+$/.test(id)) throw new Error('Invalid article filename: ' + id)
  const directory = join(process.cwd(), 'src/data/post-64')
  const article = readFileSync(join(directory, id + '.html'), 'utf8').replace(
    '<!-- post-blog-sidebar -->',
    () =>
      '<aside id="sidebar" aria-labelledby="post-blog-title">' +
      readFileSync(join(directory, 'blog-sidebar.html'), 'utf8') +
      '</aside>'
  )
  return publicArticle(id, withZeffyForms(article, loadZeffyCampaigns()))
}

export function publicArticle(id: string, article: string) {
  // The newsroom listings, like taxonomy archives, contain several long
  // articles in one scroll. Keep a focused link in view as photos load.
  const content = id.startsWith('newsroom--ahwatukee-post-64-press-releases-and-blogs')
    ? article.replace(/<img\b[^>]*>/g, archiveImage)
    : article
  return checked(
    id,
    markLinkOnly(content).replace(
      /\b(href|src)="(\/[^"]*)"/g,
      (_, attr, url) => attr + '="' + assetPath(url) + '"'
    )
  )
}

// Check the HTML exactly as a page will render it, after every rewrite, so text
// that was inert in the whole file cannot become active in a cut-out part.
function checked(id: string, body: string) {
  const problem = activeContent(body, assetPath(''))
  if (problem) throw new Error('Unsafe public article: ' + id + ' (' + problem + ')')
  return body
}

// The elements and attributes the reviewed articles use. Anything else, active
// or not, stops the build until someone reviews it and adds it here.
const articleElements = new Set(
  'a address article aside b blockquote br details div em figcaption figure h1 h2 h3 h4 h5 h6 hr i iframe img li nav ol p section span strong summary u ul wbr'.split(
    ' '
  )
)
const articleAttributes = new Set(
  'allowfullscreen alt class height href id loading open referrerpolicy rel role src start style tabindex target title width'.split(
    ' '
  )
)

// Checks the body as a browser parses it, so quoting, letter case, character
// references and spacing cannot hide a script, a handler or a script link.
// With a project mount, site paths must also be inside it. Returns what is
// wrong, or '' for an inert body.
export function activeContent(body: string, mount = '') {
  const context = defaultTreeAdapter.createElement('div', html.NS.HTML, [])
  const pending: DefaultTreeAdapterMap['parentNode'][] = [parseFragment(context, body, {})]
  for (let node = pending.pop(); node; node = pending.pop()) {
    for (const child of node.childNodes) {
      if (!('tagName' in child)) continue
      const element = child.tagName
      if (child.namespaceURI !== html.NS.HTML || !articleElements.has(element))
        return '<' + element + '>'
      for (const { name, value } of child.attrs) {
        if (!articleAttributes.has(name) && !/^(?:aria|data)-[a-z0-9-]+$/.test(name))
          return element + ' ' + name
        if ((name === 'href' || name === 'src') && !safeUrl(name, value, mount))
          return element + ' ' + name + '="' + value + '"'
      }
      pending.push(child)
    }
  }
  return ''
}

// Site paths and fragments, and web, email and phone links. Images and embeds
// load only over HTTPS. A browser drops surrounding spaces and control
// characters, and tabs and newlines inside a URL, before it reads the scheme.
function safeUrl(name: string, value: string, mount: string) {
  const url = value.replace(/^[\0-\x20]+|[\0-\x20]+$/g, '').replace(/[\t\n\r]/g, '')
  // A site path, inside the mount, that a browser won't read as another host
  // ("//host" or "/\\host"), on either export mount. The browser also resolves
  // dot segments, spelled or escaped ("/../", "/%2e%2e/"), so the resolved path
  // must stay inside the mount as well.
  if (url.startsWith('/')) {
    if (!url.startsWith(mount + '/') || !/^\/(?![/\\])/.test(url.slice(mount.length))) return false
    const resolved = new URL(url, 'https://site.invalid')
    return resolved.origin === 'https://site.invalid' && resolved.pathname.startsWith(mount + '/')
  }
  if (name === 'href' && url.startsWith('#')) return true
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(url)?.[1].toLowerCase() ?? ''
  return name === 'src' ? scheme === 'https' : ['https', 'http', 'mailto', 'tel'].includes(scheme)
}

// A paragraph or list item that is nothing but one link (WordPress's
// button-like text links, lists of links, social icons and its in-body footer
// copy) has no surrounding text to tell the link apart from, so it keeps
// WordPress's plain look. Links inside running text stay underlined (see
// PublicPage.module.css).
function markLinkOnly(html: string) {
  return html.replace(
    /<(p|li)(\s[^>]*)?>(\s*(?:<(strong|em|b)>\s*)?<a\b[^>]*>(?:(?!<\/?(?:a|p|li|ul|ol)\b)[\s\S])*<\/a>\s*(?:<\/\4>\s*)?)<\/\1>/g,
    (block, tag, attributes = '', inner, wrapper) =>
      wrapper && !new RegExp('</' + wrapper + '>\\s*$').test(inner)
        ? block
        : '<' + tag + attributes + ' data-link-only="">' + inner + '</' + tag + '>'
  )
}

// The list of primary categories and its labels come from the shared
// WordPress sidebar. Only the Community Events family has a nested topic.
export function readArchiveSidebar(path: string) {
  const sidebar = readArticle('blog-sidebar')
  if (!path.startsWith('/topics/')) return sidebar

  const current = assetPath(path)
  const category = assetPath(path.replace(/\/page\/\d+\/$/, '/'))
  const community = assetPath('/topics/community-events/')
  const nested = assetPath('/topics/community-events/honor-flights/')
  const list = category.startsWith(community)
    ? sidebar.replace(
        'Community Events (9)</a>',
        () =>
          'Community Events (9)</a><ul><li><a href="' + nested + '">Honor Flights (1)</a></li></ul>'
      )
    : sidebar

  let label = ''
  const marked = list.replace(/<a href="([^"]+)">([^<]+)<\/a>/g, (link, url, text) => {
    if (url !== category) return link
    label = text
    const state = url === current ? 'page' : 'true'
    return link.replace('<a ', '<a aria-current="' + state + '" ')
  })
  if (!label) throw new Error('Missing category label for ' + path)
  return checked(
    'blog-sidebar',
    marked.replace('Select Category</summary>', () => 'Select Category — ' + label + '</summary>')
  )
}

// Reserve each picture before a lazy request starts. Divi uses shrink-to-fit
// wrappers that otherwise collapse to zero width while the image is pending.
function archiveImage(tag: string) {
  const width = tag.match(/\swidth="([1-9]\d*)"/)?.[1]
  const height = tag.match(/\sheight="([1-9]\d*)"/)?.[1]
  if (!width || !height || /\sstyle=/.test(tag)) {
    throw new Error('Expected a sized, unstyled archive image')
  }
  const size = 'width:' + width + 'px;aspect-ratio:auto ' + width + '/' + height
  const lazy = /\sloading=/.test(tag) ? '' : ' loading="lazy"'
  return tag.replace('<img', '<img' + lazy + ' style="' + size + '"')
}

// Each reviewed entry has a single body marker. A post can itself contain
// an article (National Poppy Day), a trailing byline or project navigation.
// Never take the rest of the page or a second copy of its sidebar.
export function readArchiveEntry(id: string) {
  return archiveEntry(id, readArticle(id))
}

export function archiveEntry(id: string, source: string) {
  const post = source.match(/<article\b[^>]*\sid="(post-\d+)"/)?.[1]
  const start = '<div class="entry-content">'
  const end = '<!-- end-post-body -->'
  const first = source.indexOf(start)
  const last = source.indexOf(end)
  if (!post || first < 0 || last <= first || last !== source.lastIndexOf(end)) {
    throw new Error('Missing or ambiguous archive body: ' + id)
  }
  const content = source.slice(first + start.length, last)

  // A biography may point at #officer-details in each of eight entries.
  // Keep links within their own article and preserve full-page destinations.
  const ids = new Set(Array.from(content.matchAll(/\sid="([^"]+)"/g), (match) => match[1]))
  const scoped = (name: string) => (ids.has(name) ? post + '-' + name : name)
  const shift = /<h1\b/.test(content) ? 2 : 1
  const body = content
    .replace(/\sid="([^"]+)"/g, (_, name) => ' id="' + scoped(name) + '"')
    .replace(/\shref="#([^"]+)"/g, (_, name) => ' href="#' + scoped(name) + '"')
    .replace(
      /\s(aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g,
      (_, attr, names) => ' ' + attr + '="' + names.split(/\s+/).map(scoped).join(' ') + '"'
    )
    .replaceAll(' aria-current="page"', '')
    .replace(/<img\b[^>]*>/g, archiveImage)
    // The archive title is h1, each article title is h2. Retain the original
    // Divi level for the stylesheet when nesting the body under that title.
    .replace(/<(\/?)h([1-6])\b([^>]*)>/g, (_, close, level, attributes) => {
      const tag = 'h' + Math.min(6, Number(level) + shift)
      if (close) return '</' + tag + '>'
      const style = attributes.includes('data-divi-level=')
        ? ''
        : ' data-divi-level="' + level + '"'
      return '<' + tag + attributes + style + '>'
    })
  return { post, body: checked(id, body) }
}
