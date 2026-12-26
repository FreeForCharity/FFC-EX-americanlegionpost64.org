import previews from '@/data/post-64/previews.json'
import { assetPath } from '@/lib/assetPath'

const routes: Record<string, string[]> = previews.routes
const sizes: Record<string, number[]> = previews.dimensions

// Canonical pages always use the Post's domain. Share images are files in the
// current static export, including when the build uses a Pages project path.
export function previewImages(source: string) {
  const owner = process.env.NEXT_PUBLIC_GITHUB_REPOSITORY?.split('/')[0]
  const host =
    process.env.NEXT_PUBLIC_BASE_PATH && owner && /^[a-z0-9-]+$/i.test(owner)
      ? 'https://' + owner.toLowerCase() + '.github.io'
      : 'https://americanlegionpost64.org'
  return (routes[source] ?? routes['/']).map((path) => ({
    url: host + assetPath(path),
    width: sizes[path][0],
    height: sizes[path][1],
  }))
}

export function socialMetadata(path: string, original = path) {
  const images = previewImages(original)
  return {
    openGraph: { type: 'website' as const, url: path, images },
    twitter: { card: 'summary_large_image' as const, images: images.slice(0, 1) },
  }
}
