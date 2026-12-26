import { expect, test } from '@playwright/test'
import { archives } from '../src/lib/post-64-archives'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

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
