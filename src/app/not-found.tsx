import { PostLink } from '@/components/post-64/PostLink'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-6 py-20">
      <div className="text-center max-w-md">
        <p className="text-sm font-semibold uppercase tracking-widest text-[#8b1024]">404</p>
        <h1 className="mt-3 text-3xl md:text-4xl font-bold text-[#002868]">
          We couldn&apos;t find that page.
        </h1>
        <p className="mt-4 text-base text-[#4a5568]">
          The link may be old, or the page may have moved. You can{' '}
          <PostLink className="underline text-[#8b1024]" href="/sitemap/">
            browse the site map
          </PostLink>
          ,{' '}
          <PostLink className="underline text-[#8b1024]" href="/project/post-64-calendar/">
            check the Post calendar
          </PostLink>
          , or{' '}
          <PostLink
            className="underline text-[#8b1024]"
            href="/newsroom/post-64s-monthly-newsletter/"
          >
            visit the newsletter page
          </PostLink>
          .
        </p>
        <PostLink
          href="/"
          className="mt-8 inline-flex items-center justify-center px-6 py-3 rounded-md font-semibold bg-[#002868] text-white hover:opacity-90 transition-opacity"
        >
          Back to home
        </PostLink>
      </div>
    </main>
  )
}
