import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { zeffyCampaigns } from '../../src/lib/post-64-zeffy'

// General giving is the Post's own Donate page, as on WordPress. It shows the Post's
// general Zeffy donation form once src/data/post-64/zeffy-campaigns.json names one, and
// a note on the ways to give that work now until then.
// The Peter H. Meier campaign is a memorial gift and never a general Donate target.
const donatePage = 'support-veterans/donate/'
const campaigns = zeffyCampaigns(
  JSON.parse(readFileSync('src/data/post-64/zeffy-campaigns.json', 'utf8'))
)
const { donate, memorial } = campaigns
const donateForm = donate
  ? 'iframe[src="https://www.zeffy.com/embed/donation-form/' + donate.slug + '"]'
  : '[data-pending-form="donate"]'
const memorialForm = memorial
  ? 'iframe[src="https://www.zeffy.com/embed/donation-form/' + memorial.slug + '"]'
  : '[data-pending-form="memorial"]'
const meier = 'in-the-remembrance-of-peter-h-meier'

// Until a form is on Zeffy its page shows only that note, so both must be there before
// the Post's own domain moves here.
const domain = /^https:\/\/(www\.)?americanlegionpost64\.org$/

// The fleet runs this configuration after deployment. It only reads pages: it never
// loads the form, contacts a payment processor or submits anything.
if (process.env.SMOKE_BASE_URL) {
  test('Donate opens the Post donate page, apart from the Meier memorial', async ({
    page,
    baseURL,
  }) => {
    const host = new URL(baseURL!).origin
    if (domain.test(host))
      expect(Object.keys(campaigns), 'Donate and Memorial Wall need their Zeffy forms').toEqual(
        expect.arrayContaining(['donate', 'memorial'])
      )
    await page.route('**/*', (route) => {
      const request = route.request()
      return request.method() === 'GET' && new URL(request.url()).origin === host
        ? route.continue()
        : route.abort()
    })
    await page.goto('./')
    const menu = page.locator('header nav a', { hasText: /^Donate$/ })
    await expect(menu.first()).toHaveAttribute('href', new RegExp('/' + donatePage + '$'))

    const response = await page.goto(donatePage)
    expect(response?.status()).toBe(200)
    const main = page.getByRole('main')
    await expect(main.locator(donateForm)).toHaveCount(1)
    await expect(main.locator('[href*="' + meier + '"], [src*="' + meier + '"]')).toHaveCount(0)

    // The Memorial Wall shows its own form, or its own note, on the deployed page too.
    expect((await page.goto('memorial-wall/'))?.status()).toBe(200)
    await expect(main.locator(memorialForm)).toHaveCount(1)
    await expect(main.locator('[href*="' + meier + '"], [src*="' + meier + '"]')).toHaveCount(0)

    await page.goto('donate/')
    const online = page.getByRole('region', { name: 'Online', exact: true })
    await expect(online.getByRole('link', { name: 'Open the donation page' })).toHaveAttribute(
      'href',
      new RegExp('/' + donatePage + '$')
    )
    await expect(online.locator('a[href*="' + meier + '"]')).toHaveCount(0)
  })
}
