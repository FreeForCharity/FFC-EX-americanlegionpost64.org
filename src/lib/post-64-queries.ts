import shortlinks from '@/data/post-64/shortlinks.json'
import categories from '@/data/post-64/category-queries.json'
import { assetPath } from '@/lib/assetPath'

// Only WordPress IDs and category names present in the public source can resolve.
// Nothing in the query string is used as a URL or a path segment. A category
// link's page number (WordPress's `paged`) selects one of the static archive
// pages listed in archivePages; any other value opens the category's first page.
export function legacyPostPath(search: string, hash: string, archivePages: readonly string[] = []) {
  const query = new URLSearchParams(search)
  const keys = ['p', 'page_id', 'category_name'].filter((key) => query.has(key))
  if (keys.length !== 1) return null
  const key = keys[0]
  const values = query.getAll(key)
  if (values.length !== 1) return null

  const known: Record<string, string> = key === 'category_name' ? categories : shortlinks
  const value = values[0]
  if (!Object.hasOwn(known, value)) return null
  let path = known[value]
  if (query.has('post_type')) {
    if (
      key !== 'p' ||
      query.getAll('post_type').length !== 1 ||
      query.get('post_type') !== 'project' ||
      !path.startsWith('/project/')
    )
      return null
    query.delete('post_type')
  }
  if (key === 'category_name' && query.has('paged')) {
    const pages = query.getAll('paged')
    const page = path + 'page/' + pages[0] + '/'
    if (pages.length === 1 && /^[1-9]\d*$/.test(pages[0]) && archivePages.includes(page))
      path = page
    query.delete('paged')
  }
  query.delete(key)
  const remaining = query.toString()
  return assetPath(path) + (remaining ? '?' + remaining : '') + hash
}
