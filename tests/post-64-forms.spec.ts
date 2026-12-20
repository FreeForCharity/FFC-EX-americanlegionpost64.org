import { expect, test } from '@playwright/test'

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

  await page.goto(mount + '/support-veterans/donate/')
  await page.getByRole('button', { name: 'Decline All' }).click()
  const main = page.locator('main')
  const note = main.locator('.post-form-unavailable')
  await expect(note).toBeVisible()
  await expect(note.getByRole('link', { name: 'Admin@AmericanLegionPost64.org' })).toHaveAttribute(
    'href',
    'mailto:Admin@AmericanLegionPost64.org'
  )
  await expect(main.locator('form#forminator-module-987542841 input[name="name-1"]')).toHaveCount(0)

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
