'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Calendar, MapPin } from 'lucide-react'
import { formatEventRange, getUpcomingEvents, type Event } from '@/data/events'

function EventList({ events }: { events: Event[] }) {
  return (
    <ul className="list-none p-0 space-y-6">
      {events.map((event) => (
        <li key={event.start + event.title} className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-xl md:text-2xl font-bold text-[#0a2647] mb-3">{event.title}</h3>
          <p className="flex items-start gap-3 text-sm text-gray-700">
            <Calendar className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
            <time dateTime={event.start}>{formatEventRange(event)}</time>
          </p>
          {event.location && (
            <p className="flex items-start gap-3 text-sm text-gray-700">
              <MapPin className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {event.location}
            </p>
          )}
          {event.description && <p>{event.description}</p>}
          {event.scheduleNote && (
            <p>
              {event.scheduleNote}{' '}
              <Link className="underline" href="/who-we-are/contact-us/">
                Confirm the date with the Post
              </Link>
              .
            </p>
          )}
          {event.overlappingMeeting && (
            <p>
              Outlook lists two meetings here on September 15, one at 4 PM and another at 4:30 PM.{' '}
              <Link className="underline" href="/who-we-are/contact-us/">
                Confirm the start time with the Post
              </Link>
              .
            </p>
          )}
          {event.checkSummerSchedule && (
            <p>
              The calendar lists this date during the Post’s summer break.{' '}
              <Link className="underline" href="/who-we-are/contact-us/">
                Confirm with the Post
              </Link>{' '}
              before attending.
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

export function PublishedEvents({ initial }: { initial: Event[] }) {
  const [upcoming, setUpcoming] = useState(initial)
  useEffect(() => {
    const refresh = () => setUpcoming(getUpcomingEvents())
    refresh()
    const timer = window.setInterval(refresh, 60000)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <>
      <p className="my-4">
        From the Post’s December 2026 announcement and public calendar as of December 15, 2026.
        Individual dates can differ from the regular schedule. Check Outlook for updates. The{' '}
        <Link className="underline" href="/project/monthly-meetings/">
          meeting page
        </Link>{' '}
        lists a July and August break, though the calendar includes meetings in both months.
      </p>
      {upcoming.length === 0 ? (
        <p>
          No later dates are in this list. Please{' '}
          <Link href="/who-we-are/contact-us/" className="underline">
            contact the Post
          </Link>{' '}
          for the latest schedule.
        </p>
      ) : (
        <EventList events={upcoming.slice(0, 5)} />
      )}
      {upcoming.length > 5 && (
        <details className="my-5">
          <summary className="cursor-pointer font-bold underline py-3">
            More published dates ({upcoming.length - 5})
          </summary>
          <EventList events={upcoming.slice(5)} />
        </details>
      )}
    </>
  )
}
