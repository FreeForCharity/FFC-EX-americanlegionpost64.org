import Link from 'next/link'
import { assetPath } from '@/lib/assetPath'

// The menu, search and footer use the same local paths on both export mounts.
export function PostLink({
  href,
  ...props
}: React.ComponentPropsWithoutRef<'a'> & { href: string }) {
  // A slashless project home can trigger a sibling /<repository>.txt
  // request in the exported App Router. Load the index inside the mount.
  if (href === '/') return <a href={assetPath('/')} {...props} />
  return <Link href={href} prefetch={false} {...props} />
}
