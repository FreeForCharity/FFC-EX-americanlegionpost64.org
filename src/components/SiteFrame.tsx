'use client'

import { usePathname } from 'next/navigation'
import { PostHeader, PostFooter } from './post-64/PostNavigation'

interface SiteFrameProps {
  children: React.ReactNode
  copyrightYear: number
}

export default function SiteFrame({ children, copyrightYear }: SiteFrameProps) {
  return (
    <>
      <PostHeader key={usePathname()} />
      <div id="main" tabIndex={-1} className="focus-visible:-outline-offset-2">
        {children}
      </div>
      <PostFooter copyrightYear={copyrightYear} />
    </>
  )
}
