import {
  allEvents,
  formatEventRange,
  getNextUpcomingEvents,
  getUpcomingEvents,
} from '@/data/events'
import dates from '@/data/post-64/calendar.json'

describe('Post 64 public schedule snapshot', () => {
  test('adds the two announcement dates once and stops when the published series ends', () => {
    expect(dates).toHaveLength(55)
    expect(allEvents).toHaveLength(57)
    const starts = allEvents.map(({ start }) => Date.parse(start))
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    for (const event of allEvents) {
      expect(Date.parse(event.end)).toBeGreaterThan(Date.parse(event.start))
      expect(event.start).toMatch(/-07:00$/)
    }
    const before = new Date('2026-12-15T09:00:00-07:00')
    expect(getNextUpcomingEvents(3, before).map(({ title }) => title)).toEqual([
      'Morning Coffee Connections',
      'Monthly Membership Meeting',
      'Happy Hour',
    ])
    expect(getUpcomingEvents(new Date('2027-12-15T18:00:00-07:00'))).toEqual([])
  })

  test('keeps in-progress events through the last minute of their published duration in Arizona', () => {
    const coffee = allEvents[0]
    expect(formatEventRange(coffee)).toContain('7:00 AM – 9:00 AM')
    expect(getUpcomingEvents(new Date('2026-12-16T15:59:59Z'))).toContain(coffee)
    expect(getUpcomingEvents(new Date('2026-12-16T16:00:00Z'))).not.toContain(coffee)
    const allDay = allEvents.filter((event) => event.allDay)
    expect(allDay).toHaveLength(7)
    const fall = allDay.find((event) => event.title.startsWith('Fall Break'))!
    const drive = allDay.find((event) => event.title.includes('Donations'))!
    expect(formatEventRange(fall)).toMatch(/Sep 30, 2027 – .*Oct 13, 2027 · All day/)
    expect(formatEventRange(drive)).toMatch(/Nov 9, 2027 – .*Nov 11, 2027 · All day/)
    expect(getUpcomingEvents(new Date('2027-10-14T06:59:59Z'))).toContain(fall)
    expect(getUpcomingEvents(new Date('2027-10-14T07:00:00Z'))).not.toContain(fall)
  })

  test('keeps the actual Outlook exceptions and flags overlapping meetings for confirmation', () => {
    expect(allEvents.filter((x) => x.checkSummerSchedule).map((x) => x.start.slice(0, 10))).toEqual(
      ['2027-07-14', '2027-07-21', '2027-08-11', '2027-08-18']
    )
    expect(allEvents.filter((x) => x.overlappingMeeting).map((x) => x.start)).toEqual([
      '2027-09-15T16:00:00-07:00',
      '2027-09-15T16:30:00-07:00',
    ])
    expect(allEvents.filter((x) => x.scheduleNote).map((x) => x.start.slice(0, 10))).toEqual([
      '2026-12-31',
      '2027-01-31',
      '2027-05-31',
      '2027-06-19',
      '2027-10-16',
      '2027-10-31',
    ])
  })
})
