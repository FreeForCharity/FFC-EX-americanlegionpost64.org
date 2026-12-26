// Site search for the Post 64 pages, matching the live WordPress search.
//
// WordPress (WP_Query) splits the query into words and quoted phrases, drops
// one-letter words and a short stopword list, and keeps a page when every
// remaining word appears in its title or content (a leading "-" excludes a
// word). It lists title matches first, then newest first. The index is built
// from the exported pages by scripts/post-64-search-index.cjs.

export interface SearchEntry {
  path: string
  title: string
  date: string
  text: string
}

export interface SearchHit {
  path: string
  title: string
  excerpt: string
}

// WordPress's get_search_stopwords() list for English.
const stopwords = new Set(
  'about an are as at be by com for from how in is it of on or that the this to was what when where who will with www'.split(
    ' '
  )
)

// Case-, accent- and typographic-quote-insensitive comparison, as WordPress's
// MySQL collation compares a typed apostrophe or hyphen with the stored one.
export function fold(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[‘’‛′]/g, "'")
    .replace(/[“”″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .toLowerCase()
}

interface Terms {
  include: string[]
  exclude: string[]
  // The number of words typed, as WordPress counts them for ordering.
  count: number
  sentence: string
}

export function parseQuery(query: string): Terms {
  const sentence = query.trim()
  const words = sentence.match(/".*?(?:"|$)|(?:(?<=[\t ",+])|^)[^\t ",+]+/g) ?? []
  const kept: string[] = []
  for (const word of words) {
    const term = /^".+"$/.test(word)
      ? word.replace(/^["']+|["']+$/g, '')
      : word.replace(/^["' ]+|["' ]+$/g, '')
    if (!term || (term.length === 1 && /^[a-z-]$/i.test(term))) continue
    if (stopwords.has(term.toLowerCase())) continue
    kept.push(term)
  }
  const terms = kept.length && kept.length <= 9 ? kept : sentence ? [sentence] : []
  return {
    include: terms.filter((term) => !term.startsWith('-')).map(fold),
    exclude: terms.filter((term) => term.startsWith('-')).map((term) => fold(term.slice(1))),
    count: words.length,
    sentence: /(?:\s|^)-/.test(sentence) ? '' : fold(sentence),
  }
}

// WordPress's relevance order: 1 the whole query in the title, 2 every word in
// the title, 3 any word in the title, 5 the whole query in the content, 6 the
// rest. A one-word query only puts title matches first.
function rank(terms: Terms, title: string, text: string) {
  const inTitle = terms.include.map((term) => title.includes(term))
  if (terms.count <= 1) return inTitle[0] ? 0 : 1
  if (terms.sentence && title.includes(terms.sentence)) return 1
  if (terms.include.length < 7) {
    if (inTitle.every(Boolean)) return 2
    if (terms.include.length > 1 && inTitle.some(Boolean)) return 3
  }
  if (terms.sentence && text.includes(terms.sentence)) return 5
  return 6
}

// About 200 characters of the page's text around the first matched word.
export function excerpt(text: string, term = '') {
  const at = term ? fold(text).indexOf(term) : -1
  const start = at > 60 ? text.lastIndexOf(' ', at - 60) + 1 : 0
  const end = text.indexOf(' ', start + 200)
  const piece = text.slice(start, end === -1 ? undefined : end)
  return (start > 0 ? '…' : '') + piece + (end === -1 ? '' : ' …')
}

// Folded copies, made once per entry rather than on every keystroke.
const folded = new WeakMap<SearchEntry, { title: string; text: string }>()
function foldEntry(entry: SearchEntry) {
  let value = folded.get(entry)
  if (!value) {
    value = { title: fold(entry.title), text: fold(entry.text) }
    folded.set(entry, value)
  }
  return value
}

export function searchSite(entries: SearchEntry[], query: string): SearchHit[] {
  const terms = parseQuery(query)
  if (!terms.include.length && !terms.exclude.length) return []
  return entries
    .map((entry) => {
      const { title, text } = foldEntry(entry)
      const has = (term: string) => title.includes(term) || text.includes(term)
      if (!terms.include.every(has) || terms.exclude.some(has)) return null
      return { entry, order: rank(terms, title, text) }
    })
    .filter((hit) => hit !== null)
    .sort((a, b) => a.order - b.order || b.entry.date.localeCompare(a.entry.date))
    .map(({ entry }) => ({
      path: entry.path,
      title: entry.title,
      excerpt: excerpt(
        entry.text,
        terms.include.find((term) => !foldEntry(entry).title.includes(term))
      ),
    }))
}
