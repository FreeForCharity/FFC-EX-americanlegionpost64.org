import { readFileSync } from 'node:fs'
import { axe } from 'jest-axe'
import { activeContent, readArticle } from '@/lib/post-64-articles'
import {
  loadZeffyCampaigns,
  otherCampaigns,
  pendingForm,
  withZeffyForms,
  zeffyCampaigns,
  zeffyEmbed,
} from '@/lib/post-64-zeffy'

// Fictional campaigns only. Nothing here requests Zeffy, WordPress or the live site.
const fixture = 'tests/fixtures/post-64-zeffy-campaigns.json'
const fictional = JSON.parse(readFileSync(fixture, 'utf8'))
const donate = 'https://www.zeffy.com/embed/donation-form/' + fictional.donate.slug
const memorial = 'https://www.zeffy.com/embed/donation-form/' + fictional.memorial.slug
const meier = 'https://www.zeffy.com/embed/donation-form/in-the-remembrance-of-peter-h-meier'
const mounts = ['', '/FFC-EX-americanlegionpost64.org']

const saved = { ...process.env }
afterEach(() => {
  process.env = { ...saved }
})

test('Donate and Memorial Wall wait for their own Zeffy forms; Contact Us links the Post’s Zeffy page', () => {
  expect(loadZeffyCampaigns()).toEqual({ contact: { slug: 'american-legion-23' } })
  for (const [id, form] of [
    ['support-veterans--donate', 'donate'],
    ['memorial-wall', 'memorial'],
  ]) {
    expect(readArticle(id).split('data-pending-form="' + form + '"')).toHaveLength(2)
    expect(readArticle(id)).not.toContain('data-wordpress-form')
    expect(readArticle(id)).not.toContain('zeffy.com')
  }
  for (const id of ['who-we-are--contact-us', 'membership', 'what-we-do']) {
    expect(readArticle(id)).toContain(
      'href="https://www.zeffy.com/en-US/organizations/american-legion-23"'
    )
    expect(readArticle(id)).not.toContain('data-wordpress-form')
    expect(readArticle(id)).not.toContain('zeffy.com/embed')
  }
})

test('the contact link names the Post’s Zeffy page and gives the Post’s email', async () => {
  document.body.innerHTML =
    '<main>' + zeffyEmbed('contact', { slug: 'fixture-post-64' }) + '</main>'
  const links = [...document.querySelectorAll('a')].map((a) => [a.textContent, a.href])
  expect(links).toEqual([
    ['Message Post 64 on Zeffy', 'https://www.zeffy.com/en-US/organizations/fixture-post-64'],
    ['Admin@AmericanLegionPost64.org', 'mailto:Admin@AmericanLegionPost64.org'],
  ])
  expect(document.body.textContent).toContain('choose “Contact us” there')
  expect(await axe(document.body)).toHaveNoViolations()
})

test.each(mounts)('puts each campaign only in its own form’s place on %s', (base) => {
  process.env.NEXT_PUBLIC_BASE_PATH = base
  process.env.POST64_ZEFFY_CAMPAIGNS = fixture
  const page = (id: string) => readArticle(id)

  const donatePage = page('support-veterans--donate')
  expect(donatePage.split(donate)).toHaveLength(2)
  expect(donatePage).not.toContain('data-wordpress-form')
  expect(donatePage).not.toContain(memorial)
  expect(donatePage).not.toContain('in-the-remembrance-of-peter-h-meier')

  const memorialPage = page('memorial-wall')
  expect(memorialPage.split(memorial)).toHaveLength(2)
  expect(memorialPage).toContain('height="1500"')
  expect(memorialPage).not.toContain('data-wordpress-form')
  expect(memorialPage).not.toContain(donate)
  expect(memorialPage).not.toContain('in-the-remembrance-of-peter-h-meier')

  // The Meier memorial keeps its own campaign and nothing else.
  const meierPage = page('support-veterans--peter-h-meier')
  expect(meierPage).toContain(meier)
  expect(meierPage).not.toContain(donate)
  expect(meierPage).not.toContain(memorial)

  // Contact Us is not in the test file, so here it gives the Post's email instead.
  for (const id of ['who-we-are--contact-us', 'membership', 'what-we-do']) {
    expect(page(id)).toContain('data-pending-form="contact"')
    expect(page(id)).toContain('href="mailto:Admin@AmericanLegionPost64.org"')
    expect(page(id)).not.toContain('data-wordpress-form')
    expect(page(id)).not.toContain('zeffy.com/embed')
  }
})

test('the embed names the form and gives a plain link and the Post’s email', async () => {
  const embed = zeffyEmbed('donate', fictional.donate)
  for (const base of mounts) expect(activeContent(embed, base)).toBe('')
  document.body.innerHTML =
    '<main>' + embed + zeffyEmbed('memorial', fictional.memorial) + '</main>'
  const [first, second] = document.querySelectorAll('iframe')
  expect(first.title).toBe('American Legion Post 64 donation form on Zeffy')
  expect(second.title).toBe('Memorial Wall form on Zeffy')
  const links = [...document.querySelectorAll('a')].map((a) => [a.textContent, a.href])
  expect(links).toEqual([
    [
      'Open the donation form on Zeffy',
      'https://www.zeffy.com/en-US/donation-form/' + fictional.donate.slug,
    ],
    ['Admin@AmericanLegionPost64.org', 'mailto:Admin@AmericanLegionPost64.org'],
    [
      'Open the Memorial Wall form on Zeffy',
      'https://www.zeffy.com/en-US/donation-form/' + fictional.memorial.slug,
    ],
    ['Admin@AmericanLegionPost64.org', 'mailto:Admin@AmericanLegionPost64.org'],
  ])
  expect(await axe(document.body, { iframes: false })).toHaveNoViolations()
})

test('a form without a confirmed campaign says so and gives ways that work now', async () => {
  const spot = '<div class="post-wordpress-form" data-wordpress-form="987542841"></div>'
  for (const campaigns of [{}, { memorial: fictional.memorial }])
    expect(withZeffyForms(spot, campaigns)).toBe(pendingForm('donate'))

  document.body.innerHTML =
    '<main>' + pendingForm('donate') + pendingForm('memorial') + pendingForm('contact') + '</main>'
  const notes = [...document.querySelectorAll('.post-form-pending')]
  expect(notes.map((note) => note.textContent)).toEqual([
    'Online donations aren’t open on this page yet. Until they are, you can give by check or email Admin@AmericanLegionPost64.org.',
    'The Memorial Wall form isn’t open on this page yet. To honor a veteran now, email Admin@AmericanLegionPost64.org with your veteran’s name and branch of service, and the name and mailing address for your poppy. For the donation, you can give by check.',
    'To reach the Post, email Admin@AmericanLegionPost64.org.',
  ])
  for (const link of document.querySelectorAll('a'))
    expect(['/donate/#check', 'mailto:Admin@AmericanLegionPost64.org']).toContain(
      link.getAttribute('href')
    )
  for (const base of mounts)
    expect(
      activeContent(
        document.querySelector('main')!.innerHTML.replaceAll('"/', '"' + base + '/'),
        base
      )
    ).toBe('')
  expect(await axe(document.body)).toHaveNoViolations()
})

test.each<[unknown, string]>([
  [[], 'expected an object'],
  [{ newsletter: { slug: 'post-64-news' } }, 'unknown form "newsletter"'],
  [{ contact: { slug: 'post-64', height: 900 } }, 'contact has no height'],
  [{ donate: 'post-64-donations' }, 'donate must be an object'],
  [{ donate: { slug: 'https://www.zeffy.com/en-US/donation-form/x' } }, 'campaign slug'],
  [{ donate: { slug: 'Post-64' } }, 'campaign slug'],
  [{ donate: { slug: '../x' } }, 'campaign slug'],
  [{ donate: { slug: 'x" onload="alert(1)' } }, 'campaign slug'],
  [{ donate: { slug: '' } }, 'campaign slug'],
  [{ donate: { slug: 'post-64', url: 'https://example.org' } }, 'unknown fields'],
  // One form for both would lose the veteran's name, branch and mailing address.
  [{ donate: { slug: 'post-64' }, memorial: { slug: 'post-64' } }, 'must be different campaigns'],
  [{ memorial: { slug: 'post-64', height: 100 } }, 'height'],
  [{ memorial: { slug: 'post-64', height: '900' } }, 'height'],
  ...[...otherCampaigns, 'spring-fling', 'spring-fling-4'].flatMap((slug): [unknown, string][] => [
    [{ donate: { slug } }, 'cannot use the ' + slug],
    [{ memorial: { slug } }, 'cannot use the ' + slug],
  ]),
])('refuses campaigns that could reach the wrong place: %j', (value, problem) => {
  expect(() => zeffyCampaigns(value)).toThrow(problem)
})

test('the fictional test campaigns stop a real build', () => {
  expect(() => zeffyCampaigns(fictional)).toThrow('fictional test campaign outside a test build')
  expect(zeffyCampaigns(fictional, true)).toEqual(fictional)
})

test('a broken campaign file stops the build', () => {
  process.env.POST64_ZEFFY_CAMPAIGNS = 'package.json'
  expect(() => readArticle('support-veterans--donate')).toThrow('Zeffy campaigns: unknown form')
})
