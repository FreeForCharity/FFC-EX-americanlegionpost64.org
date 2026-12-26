import { subscribeMailto } from '@/lib/post-64-newsletter'
import Link from 'next/link'
import { socialMetadata } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import { Send } from 'lucide-react'
import { PageHeader, PageBody } from '@/components/ui/page-shell'
import { postInfo } from '@/lib/post-info'

export const metadata: Metadata = {
  title: 'Newsletter Sign-Up',
  description:
    'Subscribe to the American Legion Post 64 monthly newsletter for upcoming events, member news, and veteran resources in Ahwatukee.',
  alternates: { canonical: '/newsletter/' },
  ...socialMetadata('/newsletter/', '/newsroom/post-64s-monthly-newsletter/'),
}

export default function NewsletterPage() {
  return (
    <main>
      <PageHeader
        eyebrow="Stay Connected"
        title="Subscribe to the Newsletter"
        intro="Request the Post’s monthly newsletter for events, meeting reminders, member news and resources for Ahwatukee veterans."
      />
      <PageBody>
        <p>
          <Link
            className="underline font-bold text-[#8b1024]"
            href="/newsroom/post-64s-monthly-newsletter/"
          >
            Post 64 newsletter index and past issue requests
          </Link>
        </p>
        <section aria-labelledby="how-to-subscribe">
          <h2 id="how-to-subscribe" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            How to Subscribe
          </h2>
          <p>
            Click the button below and a pre-filled email will open in your default mail
            application. Send the email to request a subscription. Opening the draft does not enroll
            you.
          </p>
          <p>
            <a
              href={subscribeMailto}
              className="inline-flex items-center px-6 py-3 rounded-full bg-[#b71c1c] hover:bg-[#9b1414] text-white font-bold uppercase tracking-wide transition-colors"
            >
              <Send className="w-4 h-4 mr-2" aria-hidden="true" /> Email Us to Subscribe
            </a>
          </p>
          <p className="text-sm text-gray-600">
            Prefer to type it out manually? Email{' '}
            <a href={`mailto:${postInfo.email}`} className="text-[#b71c1c] font-semibold">
              {postInfo.email}
            </a>{' '}
            with the subject line <em>Newsletter Sign-Up</em>.
          </p>
        </section>

        <section aria-labelledby="what-to-expect">
          <h2 id="what-to-expect" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            What to Expect
          </h2>
          <ul className="list-disc pl-6 space-y-1">
            <li>Monthly Post 64 news.</li>
            <li>Upcoming Post 64 meetings, social gatherings, and community service days.</li>
            <li>Brief updates on legislation and resources affecting Arizona veterans.</li>
            <li>Member spotlights and event recaps.</li>
          </ul>
        </section>

        <section aria-labelledby="unsubscribe">
          <h2 id="unsubscribe" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            Unsubscribing
          </h2>
          <p>
            To request removal from the mailing list, email{' '}
            <a href={`mailto:${postInfo.email}`} className="text-[#b71c1c] font-semibold">
              {postInfo.email}
            </a>
            .
          </p>
        </section>
      </PageBody>
    </main>
  )
}
