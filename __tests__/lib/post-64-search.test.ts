import { excerpt, parseQuery, searchSite, type SearchEntry } from '@/lib/post-64-search'
import entries from '@/data/post-64/search-entries.json'
import pages from '@/data/post-64/pages.json'

const entry = (path: string, title: string, date: string, text: string): SearchEntry => ({
  path,
  title,
  date,
  text,
})

const index = [
  entry('/old-meeting/', 'Monthly Meetings', '2020-01-01T00:00:00', 'Members meet monthly.'),
  entry('/new-post/', 'Spring Fling', '2026-03-07T00:00:00', 'Join the meeting after the fling.'),
  entry('/older-post/', 'Boys State 2019', '2019-06-01T00:00:00', 'Boys State at NAU.'),
  entry('/press/', 'Press Release', '2024-01-01T00:00:00', 'The meeting time moves to 1630.'),
  entry('/state/', 'State Convention', '2025-01-01T00:00:00', 'Boys and girls attend.'),
]

describe('Post 64 site search', () => {
  it('splits words and phrases like WordPress and drops stopwords and single letters', () => {
    expect(parseQuery('the honor  guard')).toMatchObject({ include: ['honor', 'guard'], count: 3 })
    expect(parseQuery('"boys state" a')).toMatchObject({ include: ['boys state'] })
    expect(parseQuery('poppy -drive')).toMatchObject({ include: ['poppy'], exclude: ['drive'] })
    // A query of only stopwords is searched as typed.
    expect(parseQuery('the')).toMatchObject({ include: ['the'] })
  })

  it('lists title matches first, then the newest pages', () => {
    expect(searchSite(index, 'meeting').map((hit) => hit.path)).toEqual([
      '/old-meeting/',
      '/new-post/',
      '/press/',
    ])
  })

  it('needs every word, ranks the whole phrase in a title first and excludes "-" words', () => {
    expect(searchSite(index, 'boys state').map((hit) => hit.path)).toEqual([
      '/older-post/',
      '/state/',
    ])
    expect(searchSite(index, 'meeting -fling').map((hit) => hit.path)).toEqual([
      '/old-meeting/',
      '/press/',
    ])
    expect(searchSite(index, 'nothing-here')).toEqual([])
  })

  it('ignores case, accents and typographic apostrophes', () => {
    const typed = [entry('/v/', 'Veteran’s Day', '2024-01-01T00:00:00', 'Café')]
    expect(searchSite(typed, "veteran's")).toHaveLength(1)
    expect(searchSite(typed, 'CAFE')).toHaveLength(1)
  })

  it('shows the text around the first word the title does not contain', () => {
    const text = 'Lorem '.repeat(40) + 'The meeting time moves to 1630. ' + 'Ipsum '.repeat(60)
    const [hit] = searchSite([entry('/p/', 'Press', '2024-01-01T00:00:00', text)], 'meeting')
    expect(hit.excerpt).toMatch(/^….*The meeting time moves to 1630\..* …$/)
    expect(excerpt('Short text.')).toBe('Short text.')
  })

  it('searches every page, post and project WordPress searches, all of them exported', () => {
    expect(entries).toHaveLength(118)
    const exported = new Set([
      ...pages.map((page) => page.path),
      '/who-we-are/',
      '/who-we-are/our-organization/',
    ])
    expect(entries.filter(({ path }) => !exported.has(path))).toEqual([])
    expect(new Set(entries.map(({ path }) => path)).size).toBe(entries.length)
  })
})
