import { expect, test } from '@playwright/test'
import { archives } from '../src/lib/post-64-archives'
import { loadZeffyCampaigns } from '../src/lib/post-64-zeffy'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const wordpress = 'https://americanlegionpost64.org'
const front = '/wp-content/plugins/forminator/build/front/front.multi.min.js'

// Stands in for WordPress's jQuery and Forminator: it fills the form the way
// Forminator's response does, without asking WordPress for anything.
const fixtureJquery = `window.jQuery = function (form) {
  return {
    forminatorLoader: function () {
      form.insertAdjacentHTML('beforeend',
        '<div class="forminator-row"><label>Fixture name <input name="name-1"></label></div>')
    },
  }
}`

test('a form page after a failed WordPress file loads its form without a reload', async ({
  page,
  baseURL,
}) => {
  // Contact Us carries the last WordPress form; once it links to Zeffy no page loads
  // a WordPress form (the loader itself is covered in WordPressForms.test.tsx).
  test.skip(Boolean(loadZeffyCampaigns().contact), 'Contact Us links to the Post’s Zeffy')
  const requested: string[] = []
  const blocked: string[] = []
  let failFront = true
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET' && request.method() !== 'HEAD') {
      // No form submission, payment or other POST ever leaves the browser.
      blocked.push(request.method() + ' ' + url.href)
      return route.abort()
    }
    if (url.origin === new URL(baseURL!).origin) return route.continue()
    if (url.origin !== wordpress) return route.abort()
    requested.push(url.pathname)
    if (url.pathname.endsWith('.css')) return route.fulfill({ contentType: 'text/css', body: '' })
    if (url.pathname === front && failFront) {
      // A temporary failure: the first request for this file does not arrive.
      failFront = false
      return route.abort('connectionreset')
    }
    const body = url.pathname.endsWith('/jquery.min.js') ? fixtureJquery : ''
    return route.fulfill({ contentType: 'text/javascript', body })
  })

  await page.goto(mount + '/who-we-are/contact-us/')
  await page.getByRole('button', { name: 'Decline All' }).click()
  const main = page.locator('main')
  const note = main.locator('.post-form-unavailable')
  await expect(note).toBeVisible()
  await expect(note.getByRole('link', { name: 'Admin@AmericanLegionPost64.org' })).toHaveAttribute(
    'href',
    'mailto:Admin@AmericanLegionPost64.org'
  )
  await expect(main.locator('form#forminator-module-987530557 input[name="name-1"]')).toHaveCount(0)

  // Mark this document; an in-site navigation keeps it, a full page load does not.
  await page.evaluate(() => Object.assign(window, { sameDocument: true }))
  await page
    .getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Membership', exact: true })
    .click()
  await expect(page).toHaveURL(mount + '/membership/')
  await expect(main.locator('form#forminator-module-987530557 input[name="name-1"]')).toBeVisible()
  await expect(main.locator('.post-form-unavailable')).toHaveCount(0)
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true)

  // The failed file was asked for again; the files that loaded were reused.
  expect(requested.filter((path) => path === front)).toHaveLength(2)
  expect(requested.filter((path) => path.endsWith('/jquery.min.js'))).toHaveLength(1)
  expect(blocked).toEqual([])
})

// These posts asked visitors to submit a form that is not on the page (nor on
// WordPress). Each now links to the Contact Us page, on either export mount.
test('the Questions? sections link to the Contact Us page and its Zeffy contact link', async ({
  page,
  request,
  baseURL,
}) => {
  await page.route('**/*', (route) => {
    const request = route.request()
    return request.method() === 'GET' && new URL(request.url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort()
  })
  const posts = ['/fall-fest-2024/', '/veteran-social-mixer-january-31-2025/']
  const listings = archives
    .filter((archive) => archive.members.some((member) => posts.includes(member)))
    .map((archive) => [archive.path, archive.members.filter((m) => posts.includes(m)).length])
  expect(listings.length).toBeGreaterThan(0)
  const contact = mount + '/who-we-are/contact-us/'
  for (const [path, count] of [
    [posts[0], 1],
    [posts[1], 1],
    ['/newsroom/ahwatukee-post-64-press-releases-and-blogs/page/2/', 2],
    ...listings,
  ] as [string, number][]) {
    await page.goto(mount + path)
    const main = page.locator('main')
    const links = main.locator('.dvmd_simple_heading_subheading').getByRole('link', {
      name: 'Contact Us',
      exact: true,
    })
    await expect(links, path).toHaveCount(count)
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('href', contact)
      await expect(link.locator('xpath=..')).toHaveText('Get In Touch on our Contact Us page.')
    }
    await expect(main.getByText(/form below/i)).toHaveCount(0)
  }

  const response = await request.get(contact, { maxRedirects: 0 })
  expect(response.status()).toBe(200)
  expect(await response.text()).toContain('data-zeffy-form="contact"')
  await page.goto(mount + posts[0])
  await page.getByRole('button', { name: 'Decline All' }).click()
  await page.locator('main .dvmd_simple_heading_subheading a').click()
  await expect(page).toHaveURL(contact)
  await expect(
    page
      .locator('main [data-zeffy-form="contact"]')
      .getByRole('link', { name: 'Message Post 64 on Zeffy' })
  ).toHaveAttribute('href', 'https://www.zeffy.com/en-US/organizations/american-legion-23')
})
