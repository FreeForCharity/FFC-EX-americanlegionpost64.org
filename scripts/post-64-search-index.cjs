#!/usr/bin/env node
// Builds out/post-64/search-index.json after `next build`.
//
// The live site's header search sends /?s=… to WordPress, which matches the
// words against the title and content of every published page, post and
// project (src/data/post-64/search-entries.json lists them, with WordPress's
// titles and dates, as its REST API served them on 2026-12-17). The static
// site searches the same pages, using the text each exported page shows.
//
// Left out, as WordPress leaves them out of a page's content: the blog
// sidebar, the posts other pages list (post sliders and listing articles),
// and anything added outside the WordPress body (site header, footer, the
// calendar appendix). Run from the repository root: node scripts/post-64-search-index.cjs

const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')

const VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
])
const HIDDEN = new Set(['script', 'style', 'template', 'noscript', 'svg', 'button'])
const BLOCK =
  /^(?:address|article|aside|blockquote|br|dd|details|div|dl|dt|figcaption|figure|footer|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|td|th|tr|ul)$/

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, name) => {
    if (name[0] === '#') {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : +name.slice(1)
      return Number.isFinite(code) ? String.fromCodePoint(code) : entity
    }
    return ENTITIES[name.toLowerCase()] ?? entity
  })
}

function attribute(attributes, name) {
  const match = new RegExp('\\s' + name + '="([^"]*)"', 'i').exec(attributes)
  return match ? match[1] : null
}

// True for elements whose text WordPress does not hold in this page's content.
function excluded(tag, attributes, ownId) {
  if (HIDDEN.has(tag)) return true
  if (/\shidden(?:[\s=]|$)/i.test(attributes)) return true
  if (attribute(attributes, 'aria-hidden') === 'true') return true
  if (tag === 'aside' && attribute(attributes, 'id') === 'sidebar') return true
  const classes = (attribute(attributes, 'class') ?? '').split(/\s+/)
  if (classes.some((name) => /^et_pb_(?:fullwidth_)?post_slider$/.test(name))) return true
  if (tag === 'article' && ownId) {
    const post = classes.find((name) => /^post-\d+$/.test(name))
    if (post && post !== 'post-' + ownId) return true
  }
  if (tag === 'nav' && !ownId) return true
  return false
}

// The visible text of an exported HTML fragment, without excluded elements.
// With `single`, the fragment starts with an element and ends where it closes.
function visibleText(html, ownId = '', single = false) {
  const parts = []
  // Open elements, each marked when it starts an excluded subtree.
  const stack = []
  let skipping = 0
  let last = 0
  const tags = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g
  for (let match; (match = tags.exec(html)); ) {
    if (!skipping) parts.push(html.slice(last, match.index))
    last = tags.lastIndex
    const [, closing, rawTag, attributes = ''] = match
    if (!rawTag) continue
    const tag = rawTag.toLowerCase()
    if (BLOCK.test(tag) && !skipping) parts.push(' ')
    if (VOID.has(tag) || attributes.trimEnd().endsWith('/')) continue
    if (closing) {
      const at = stack.findLastIndex((item) => item.tag === tag)
      if (at !== -1) skipping -= stack.splice(at).filter((item) => item.skip).length
      if (single && !stack.length) break
      continue
    }
    const skip = excluded(tag, attributes, ownId)
    if (skip) skipping += 1
    stack.push({ tag, skip })
  }
  if (!skipping && !single) parts.push(html.slice(last))
  return decode(parts.join('')).replace(/\s+/g, ' ').trim()
}

// The WordPress body of an exported page, or the main content of a page the
// static site rebuilt in React (Who We Are, Our Organization). `id` is the
// page's WordPress ID: articles of other posts inside it are listings.
function pageContent(html, id) {
  const body = html.indexOf('<div id="et-main-area"')
  if (body !== -1) return visibleText(html.slice(body), String(id), true)
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)
  if (!main) throw new Error('No <main> element')
  return visibleText(main[1])
}

function buildIndex(outDirectory, entries) {
  return entries.map(({ path, id, title, date }) => {
    const file = join(outDirectory, path, 'index.html')
    if (!existsSync(file)) throw new Error('Search entry has no exported page: ' + path)
    return { path, title, date, text: pageContent(readFileSync(file, 'utf8'), id) }
  })
}

function main() {
  const root = process.cwd()
  const out = join(root, 'out')
  const entries = JSON.parse(
    readFileSync(join(root, 'src/data/post-64/search-entries.json'), 'utf8')
  )
  const index = buildIndex(out, entries)
  mkdirSync(join(out, 'post-64'), { recursive: true })
  writeFileSync(join(out, 'post-64/search-index.json'), JSON.stringify(index))
  console.log('Post 64 search index: ' + index.length + ' pages')
}

if (require.main === module) main()

module.exports = { buildIndex, pageContent, visibleText }
