import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { archives } from '@/lib/post-64-archives'
import { previewImages } from '@/lib/post-64-previews'
import entries from '@/data/post-64/archive-entries.json'
import groups from '@/data/post-64/archives.json'
import previews from '@/data/post-64/previews.json'
import pages from '@/data/post-64/pages.json'

test('all public archive members remain reachable through adjacent pages in publication order', () => {
  const catalog = new Map(pages.map((page) => [page.path, page]))
  const index = new Map(archives.map((group) => [group.path, group]))
  expect(index.size).toBe(86)
  expect(Object.keys(entries)).toHaveLength(72)
  let placements = 0
  let images = 0
  for (const group of groups) {
    const found: string[] = []
    let current = index.get(group.path)
    expect(current?.newer).toBeUndefined()
    while (current) {
      expect(current.members.length).toBeGreaterThan(0)
      expect(current.members.length).toBeLessThanOrEqual(8)
      for (const path of current.members) {
        expect(found).not.toContain(path)
        expect(catalog.has(path)).toBe(true)
        const entry = entries[path as keyof typeof entries]
        expect(entry.title).toBeTruthy()
        expect(entry.author).toBeTruthy()
        expect(entry.published).toBeTruthy()
        if ('image' in entry) {
          expect(entry.image.alt).toBeTruthy()
          expect(existsSync(join(process.cwd(), 'public', entry.image.src))).toBe(true)
          images++
        }
        found.push(path)
      }
      if (!current.older) break
      const older = index.get(current.older)
      expect(older?.newer).toBe(current.path)
      current = older
    }
    const dates = found.map((path) => catalog.get(path)!.date)
    expect(dates).toEqual([...dates].sort().reverse())
    expect([...found].sort()).toEqual([...group.members].sort())
    placements += found.length
  }
  expect(placements).toBe(262)
  expect(images).toBe(227)
})

test('the original sharing images exist locally for all 124 WordPress routes', () => {
  expect(Object.keys(previews.routes).sort()).toEqual(
    [...pages.map((page) => page.path), '/who-we-are/', '/who-we-are/our-organization/'].sort()
  )
  for (const [path, dimensions] of Object.entries(previews.dimensions)) {
    expect(existsSync(join(process.cwd(), 'public', path))).toBe(true)
    expect(dimensions.every((n) => n > 0)).toBe(true)
  }
})

test.each([
  ['PostOwner/site', '', 'https://americanlegionpost64.org'],
  ['PostOwner/site', '/site', 'https://postowner.github.io/site'],
  ['OtherOwner/other', '/other', 'https://otherowner.github.io/other'],
])('sharing images use the current owner and mount for %s at %s', (repository, base, prefix) => {
  const original = process.env
  try {
    process.env = {
      ...original,
      NEXT_PUBLIC_GITHUB_REPOSITORY: repository,
      NEXT_PUBLIC_BASE_PATH: base,
    }
    for (const [route, paths] of Object.entries(previews.routes)) {
      expect(paths.length).toBeGreaterThan(0)
      expect(previewImages(route).map(({ url }) => url)).toEqual(paths.map((path) => prefix + path))
    }
  } finally {
    process.env = original
  }
})
