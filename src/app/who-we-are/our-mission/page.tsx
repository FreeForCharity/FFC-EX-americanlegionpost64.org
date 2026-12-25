import { PublicPage, pageMetadata } from '@/components/post-64/PublicPage'
const path = '/who-we-are/our-mission/'
export const metadata = pageMetadata(path)
export default function MissionPage() {
  return <PublicPage path={path} />
}
