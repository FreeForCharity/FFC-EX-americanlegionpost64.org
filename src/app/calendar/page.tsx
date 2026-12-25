import { socialMetadata } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PublishedEvents } from '@/components/post-64/PublishedEvents'
import { Mail } from 'lucide-react'
import { PageHeader, PageBody } from '@/components/ui/page-shell'
import { getUpcomingEvents, publicCalendar } from '@/data/events'
import { postInfo } from '@/lib/post-info'

export const metadata: Metadata = {
  title: 'Events Calendar',
  description:
    'Upcoming events, meetings, and community gatherings at American Legion Post 64 in Ahwatukee, Phoenix.',
  alternates: { canonical: '/calendar/' },
  ...socialMetadata('/calendar/', '/project/post-64-calendar/'),
}

export default function CalendarPage() {
  const upcoming = getUpcomingEvents()

  return (
    <main>
      <PageHeader
        eyebrow="On the Calendar"
        title="Events & Meetings"
        intro="Meetings, social gatherings, ceremonies, and community service days for Post 64 and the Ahwatukee veteran community. Times listed in Arizona time (no DST)."
      />
      <PageBody>
        <section aria-labelledby="upcoming-events-heading">
          <h2
            id="upcoming-events-heading"
            className="text-2xl md:text-3xl font-bold text-[#0a2647]"
          >
            Upcoming Events
          </h2>

          <p>
            <a href={publicCalendar} className="underline">
              Open the Post 64 calendar in Outlook
            </a>
            {' · '}
            <a href={publicCalendar.replace('calendar.html', 'calendar.ics')} className="underline">
              Download the calendar (.ics)
            </a>
          </p>
          <PublishedEvents initial={upcoming} />
          <Link href="/project/post-64-calendar/" className="underline">
            Post 64 Calendar
          </Link>
        </section>

        <section aria-labelledby="standing-meetings-heading" className="mt-10">
          <h2
            id="standing-meetings-heading"
            className="text-2xl md:text-3xl font-bold text-[#0a2647]"
          >
            Standing Schedule
          </h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>{postInfo.meetings.business}</li>
            <li>{postInfo.meetings.executive}</li>
          </ul>
          <p>
            The Post lists a summer break in July and August. Outlook includes meetings in both
            months. Please{' '}
            <Link className="underline" href="/who-we-are/contact-us/">
              confirm the date with the Post
            </Link>{' '}
            before traveling.
          </p>
        </section>

        <section aria-labelledby="newsletter-heading" className="mt-10">
          <h2 id="newsletter-heading" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            Stay in the Loop
          </h2>
          <p>Request the Post 64 monthly newsletter for event announcements.</p>
          <p>
            <Link
              href="/newsletter"
              className="inline-flex items-center px-6 py-3 rounded-full bg-[#b71c1c] hover:bg-[#9b1414] text-white font-bold uppercase tracking-wide transition-colors"
            >
              <Mail className="w-4 h-4 mr-2" aria-hidden="true" /> Subscribe to the Newsletter
            </Link>
          </p>
        </section>

        <section aria-labelledby="external-events-heading" className="mt-10">
          <h2
            id="external-events-heading"
            className="text-2xl md:text-3xl font-bold text-[#0a2647]"
          >
            Looking for something not listed?
          </h2>
          <p>Contact Post 64 to confirm meeting dates, times and locations.</p>
          <ul className="list-none p-0 space-y-2">
            {postInfo.leadership.map((p) => (
              <li key={p.name}>
                <strong>{p.title}:</strong> {p.name} —{' '}
                <a href={`tel:+${p.tel}`} className="text-[#b71c1c] font-semibold">
                  {p.phone}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </PageBody>
    </main>
  )
}
