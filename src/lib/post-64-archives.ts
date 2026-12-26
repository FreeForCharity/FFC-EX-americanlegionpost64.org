import groups from '@/data/post-64/archives.json'
import pages from '@/data/post-64/pages.json'

// WordPress serves eight entries per author, topic, tag or project archive.
const pageSize = 8

export type PostArchive = {
  path: string
  title: string
  members: string[]
  older?: string
  newer?: string
}

export const archives: PostArchive[] = groups.flatMap(({ path, title, members }) => {
  const byDate = pages
    .filter((page) => members.includes(page.path))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((page) => page.path)
  const count = Math.ceil(byDate.length / pageSize)
  const url = (number: number) => (number === 1 ? path : path + 'page/' + number + '/')
  return Array.from({ length: count }, (_, index) => ({
    path: url(index + 1),
    title: index === 0 ? title : title + ' · Page ' + (index + 1),
    members: byDate.slice(index * pageSize, (index + 1) * pageSize),
    older: index + 1 < count ? url(index + 2) : undefined,
    newer: index > 0 ? url(index) : undefined,
  }))
})
