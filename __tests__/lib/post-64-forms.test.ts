import { readFileSync } from 'node:fs'
import { readArticle } from '@/lib/post-64-articles'
import { zeffyForms } from '@/lib/post-64-zeffy'
import pages from '@/data/post-64/pages.json'

// Each page that shows a form on WordPress (checked 2026-12-17), by WordPress's form
// number: 987542841 Donate, 987543095 Memorial Wall, 987530557 Contact.
const forms: Record<string, string> = {
  '/support-veterans/donate/': '987542841',
  '/memorial-wall/': '987543095',
  '/who-we-are/contact-us/': '987530557',
  '/how-we-can-help/helping-you-access-va-healthcare/': '987530557',
  '/how-we-can-help/post-resources/': '987530557',
  '/membership/': '987530557',
  '/membership/meet-our-members/': '987530557',
  '/membership/membership-types/renew-your-membership/': '987530557',
  '/newsroom/post-64s-monthly-newsletter/': '987530557',
  '/project/monthly-meetings/': '987530557',
  '/project/quaterly-phoenix-street-cleaning/': '987530557',
  '/what-we-do/': '987530557',
  '/what-we-do/legislative-priorities/': '987530557',
}

const nameOf = Object.fromEntries(
  Object.entries(zeffyForms).map(([name, { wordpressForm }]) => [wordpressForm, name])
)

// Where WordPress puts each form. The build puts the Post's Zeffy form, or a note on
// how to reach the Post, in each spot (post-64-zeffy.test.ts).
test('every form keeps its place on the same page, and only there', () => {
  expect(new Set(Object.values(forms))).toEqual(new Set(Object.keys(nameOf)))
  const saved = process.env.POST64_ZEFFY_CAMPAIGNS
  process.env.POST64_ZEFFY_CAMPAIGNS = 'tests/fixtures/post-64-zeffy-none.json'
  try {
    for (const page of pages) {
      const source = readFileSync('src/data/post-64/' + page.id + '.html', 'utf8')
      const marked = Array.from(source.matchAll(/data-wordpress-form="([^"]*)"/g), (m) => m[1])
      const wanted = forms[page.path] ? [forms[page.path]] : []
      expect([page.path, marked]).toEqual([page.path, wanted])
      const shown = Array.from(
        readArticle(page.id).matchAll(/data-pending-form="([^"]*)"/g),
        (m) => m[1]
      )
      expect([page.path, shown]).toEqual([page.path, wanted.map((form) => nameOf[form])])
    }
  } finally {
    if (saved === undefined) delete process.env.POST64_ZEFFY_CAMPAIGNS
    else process.env.POST64_ZEFFY_CAMPAIGNS = saved
  }
})

test('no page is left with an empty spot where WordPress showed a form', () => {
  for (const page of pages) {
    expect([page.path, readArticle(page.id).includes('data-wordpress-form')]).toEqual([
      page.path,
      false,
    ])
  }
})

test('general Donate links never open the Peter H. Meier memorial campaign', () => {
  for (const page of pages) {
    const html = readArticle(page.id)
    for (const [, href, label] of html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)) {
      if (!/\bdonate\b/i.test(label) || /meier/i.test(label)) continue
      expect([page.path, label, href]).not.toEqual([
        page.path,
        label,
        expect.stringMatching(/peter-h-meier/),
      ])
    }
  }
})

test('WordPress Donate links open the donate form, where WordPress sends /donate', () => {
  // WordPress answers /donate and /donate/ with a 301 to /support-veterans/donate/
  // (checked 2026-12-17); here /donate/ is FFC's Ways to Give page.
  for (const page of pages) {
    const html = readArticle(page.id)
    expect([page.path, /href="\/donate\/?"/.test(html)]).toEqual([page.path, false])
  }
  const election = pages.find(({ path }) => path === '/elections-2024/')!
  expect(readArticle(election.id)).toMatch(
    /<a [^>]*href="\/support-veterans\/donate\/"[^>]*>Donate for the New Year<\/a>/
  )
})

test('WordPress pages show only the email addresses WordPress shows', () => {
  // Addresses on the live site (checked 2026-12-17), apart from Divi template filler.
  // Addresses inside URLs (the Outlook calendar links) are part of a link, not contact details.
  const live = [
    'contact@americanlegionpost64.org',
    'admin@americanlegionpost64.org',
    'privacy@legion.org',
    'cs@legion.org',
  ]
  for (const page of pages) {
    const html = readArticle(page.id).replace(/<wbr\/?>/g, '')
    for (const [address] of html.matchAll(/(?<![/\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
      expect([page.path, live.includes(address.toLowerCase())]).toEqual([page.path, true])
    }
  }
})

test('every Terms & Conditions label opens the Post Terms page, not Privacy', () => {
  // Project brief: a Terms label opens a Terms page. The Post's own page is
  // /home/privacy-policy/terms-conditions/ on WordPress; the site footer already uses it.
  for (const page of pages) {
    const html = readArticle(page.id)
    for (const [, href] of html.matchAll(
      /<a [^>]*href="([^"]*)"[^>]*>Terms &amp; Conditions<\/a>/g
    )) {
      expect([page.path, href]).toEqual([page.path, '/home/privacy-policy/terms-conditions/'])
    }
  }
})
