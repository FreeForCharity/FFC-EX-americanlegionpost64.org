import { LegacyPostQuery } from '@/components/post-64/LegacyPostQuery'
import { PublicPage, pageMetadata } from '@/components/post-64/PublicPage'
import { archives } from '@/lib/post-64-archives'

export const metadata = pageMetadata('/')

// Old WordPress category links can ask for a later page of a topic archive.
const topicPages = archives
  .map((archive) => archive.path)
  .filter((path) => path.startsWith('/topics/') && path.includes('/page/'))

export default function HomePage() {
  return (
    <>
      <LegacyPostQuery archivePages={topicPages} />
      <PublicPage path="/" />
    </>
  )
}
