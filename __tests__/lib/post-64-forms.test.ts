import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readArticle } from '@/lib/post-64-articles'
import { FORMS_BACKEND, wordpressForms } from '@/components/post-64/WordPressForms'
import { wordpressPostId } from '@/components/post-64/PublicPage'
import pages from '@/data/post-64/pages.json'

// Each page that shows a Forminator form on WordPress (checked 2026-12-17), by form:
// 987542841 Donate, 987543095 Memorial Wall, 987530557 Contact.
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

function placeholders(html: string) {
  return Array.from(html.matchAll(/data-wordpress-form="([^"]*)"/g), (m) => m[1])
}

// Where WordPress puts each form, without the Zeffy forms that now replace them
// (those are tested in post-64-zeffy.test.ts).
describe('the WordPress forms', () => {
  const saved = process.env.POST64_ZEFFY_CAMPAIGNS
  beforeAll(() => {
    process.env.POST64_ZEFFY_CAMPAIGNS = 'tests/fixtures/post-64-zeffy-none.json'
  })
  afterAll(() => {
    if (saved === undefined) delete process.env.POST64_ZEFFY_CAMPAIGNS
    else process.env.POST64_ZEFFY_CAMPAIGNS = saved
  })

  test('every WordPress form keeps its place on the same page, and only there', () => {
    for (const page of pages) {
      const found = placeholders(readArticle(page.id))
      expect([page.path, found]).toEqual([page.path, forms[page.path] ? [forms[page.path]] : []])
    }
  })

  test('each form spot is an inert marker for a known form, with its WordPress styles alongside', () => {
    expect([...new Set(Object.values(forms))].sort()).toEqual([...wordpressForms].sort())
    for (const id of wordpressForms) {
      const page = pages.find(({ path }) => forms[path] === id)!
      expect(readArticle(page.id)).toContain(
        `<div class="post-wordpress-form" data-wordpress-form="${id}"></div>`
      )
      const css = readFileSync(join(process.cwd(), 'public/post-64/forms', id + '.min.css'), 'utf8')
      expect(css).toContain('#forminator-module-' + id)
      expect(css).not.toMatch(/url\(|@import/)
    }
    expect(existsSync(join(process.cwd(), 'public/post-64/forms'))).toBe(true)
  })
})

test('pages carry the WordPress forms, not stand-in notices', () => {
  for (const page of pages) {
    const html = readArticle(page.id)
    expect([page.path, html.includes('Email or call Post 64')]).toEqual([page.path, false])
    expect([page.path, /form[^.]* is unavailable\./i.test(html)]).toEqual([page.path, false])
  }
})

test('the forms backend is the Post WordPress site and posts come from page classes', () => {
  expect(FORMS_BACKEND).toBe('https://americanlegionpost64.org')
  const donate = pages.find(({ path }) => path === '/support-veterans/donate/')!
  expect(wordpressPostId(donate.classes)).toMatch(/^\d+$/)
  expect(wordpressPostId('home page-template-default page')).toBe('0')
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
