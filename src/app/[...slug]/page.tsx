import { socialMetadata } from '@/lib/post-64-previews'
import aliases from '@/data/post-64/aliases.json'
import { archives } from '@/lib/post-64-archives'
import { PublicPage, pageMetadata, wordpressTitle } from '@/components/post-64/PublicPage'
import { ArchiveEntries } from '@/components/post-64/ArchiveEntries'
import pages from '@/data/post-64/pages.json'

type Props = { params: Promise<{ slug: string[] }> }

// Only these public, captured routes exist. Unlisted paths use the static 404.
export const dynamicParams = false
export function generateStaticParams() {
  return [...pages, ...archives, ...Object.keys(aliases).map((path) => ({ path }))]
    .filter(({ path }) => path !== '/' && path !== '/who-we-are/our-mission/')
    .map(({ path }) => ({ slug: path.slice(1, -1).split('/') }))
}
async function route({ params }: Props) {
  const path = '/' + (await params).slug.join('/') + '/'
  const targets: Record<string, string> = aliases
  return targets[path] ?? path
}
export async function generateMetadata(props: Props) {
  const path = await route(props)
  const group = archives.find((item) => item.path === path)
  return group
    ? {
        title: { absolute: wordpressTitle(path, group.title + ' | Ahwatukee American Legion') },
        alternates: { canonical: path },
        ...socialMetadata(path, group.members[0]),
      }
    : pageMetadata(path)
}
export default async function Page(props: Props) {
  const path = await route(props)
  const group = archives.find((item) => item.path === path)
  return group ? <ArchiveEntries group={group} /> : <PublicPage path={path} />
}
