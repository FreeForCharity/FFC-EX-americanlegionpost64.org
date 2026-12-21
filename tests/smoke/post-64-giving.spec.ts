import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { zeffyCampaigns } from '../../src/lib/post-64-zeffy'

// General giving is the Post's own Donate page, as on WordPress: its Forminator form
// 987542841 (card through Stripe, or PayPal and Venmo), which the Post's WordPress runs,
// until the Post confirms its own general-fund Zeffy campaign and the site embeds that
// campaign there instead (src/data/post-64/zeffy-campaigns.json).
// The Peter H. Meier campaign is a memorial gift and never a general Donate target.
const donatePage = 'support-veterans/donate/'
const donate = zeffyCampaigns(
  JSON.parse(readFileSync('src/data/post-64/zeffy-campaigns.json', 'utf8'))
).donate
const donateForm = donate
  ? 'iframe[src="https://www.zeffy.com/embed/donation-form/' + donate.slug + '"]'
  : 'form#forminator-module-987542841'
const meier = 'in-the-remembrance-of-peter-h-meier'

// The fleet runs this configuration after deployment. It only reads pages: it never
// loads the form, contacts a payment processor or submits anything.
if (process.env.SMOKE_BASE_URL) {
  test('Donate opens the Post donate page and its form, apart from the Meier memorial', async ({
    page,
    baseURL,
  }) => {
    const host = new URL(baseURL!).origin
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

    await page.goto('donate/')
    const online = page.getByRole('region', { name: 'Online', exact: true })
    await expect(online.getByRole('link', { name: /donate/i })).toHaveAttribute(
      'href',
      new RegExp('/' + donatePage + '$')
    )
    await expect(online.locator('a[href*="' + meier + '"]')).toHaveCount(0)
  })
}
