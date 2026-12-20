import publishedDates from './post-64/calendar.json'

export interface Event {
  title: string
  /** America/Phoenix, ISO 8601 with offset. All-day ends are exclusive. */
  start: string
  end: string
  allDay?: boolean
  location?: string
  description?: string
  checkSummerSchedule?: boolean
  overlappingMeeting?: boolean
  scheduleNote?: string
}

export const publicCalendar =
  'https://outlook.office365.com/owa/calendar/c67dd9081f5f42fd83c5a9f88ad05443@americanlegionpost64.org/6cc06ee8d129416d9211f0a4e4c890b014384596194765479388/calendar.html'

// Only the confirmed, public Outlook dates published as of 15 December 2026.
// The snapshot expands RRULEs through their stated limits, honoring exceptions.
// The Post's December announcement adds these two dates. Its December 16
// membership meeting is already in Outlook and is listed just once.
const announced: Event[] = [
  {
    title: 'Morning Coffee Connections',
    start: '2026-12-16T07:00:00-07:00',
    end: '2026-12-16T09:00:00-07:00',
    location: 'Parlor Doughnuts, 4025 E. Chandler Blvd.',
    description: 'All veterans, families and friends are welcome.',
  },
  {
    title: 'Happy Hour',
    start: '2026-12-23T15:30:00-07:00',
    end: '2026-12-23T19:00:00-07:00',
    location: 'Philly’s, 4855 E Warner Rd.',
    description: 'All veterans, families and friends are welcome.',
  },
]

export const allEvents: readonly Event[] = [...publishedDates, ...announced].sort(
  (a, b) => Date.parse(a.start) - Date.parse(b.start)
)

/** Keep events, including multi-day observances, visible through their last day. */
export function getUpcomingEvents(now: Date = new Date()): Event[] {
  return allEvents.filter((event) => Date.parse(event.end) > now.getTime())
}

export function getNextUpcomingEvents(n = 5, now: Date = new Date()): Event[] {
  return getUpcomingEvents(now).slice(0, n)
}

const timeZone = 'America/Phoenix'
const day = new Intl.DateTimeFormat('en-US', {
  timeZone,
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})
const time = new Intl.DateTimeFormat('en-US', {
  timeZone,
  hour: 'numeric',
  minute: '2-digit',
})

export function formatEventRange(event: Event) {
  const start = Date.parse(event.start)
  const last = Date.parse(event.end) - (event.allDay ? 1 : 0)
  const firstDay = day.format(start)
  const lastDay = day.format(last)
  const dateRange = firstDay === lastDay ? firstDay : firstDay + ' – ' + lastDay
  if (event.allDay) return dateRange + ' · All day'
  const end = firstDay === lastDay ? time.format(last) : lastDay + ', ' + time.format(last)
  return firstDay + ', ' + time.format(start) + ' – ' + end
}
