import { LegacyPostQuery } from '@/components/post-64/LegacyPostQuery'
import { PublicPage, pageMetadata } from '@/components/post-64/PublicPage'

export const metadata = pageMetadata('/')

export default function HomePage() {
  return (
    <>
      <LegacyPostQuery />
      <PublicPage path="/" />
    </>
  )
}
