import { expect, test } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

test.use({ serviceWorkers: 'block' })
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', (r) => {
    const req = r.request()
    return req.method() === 'GET' && new URL(req.url()).origin === new URL(baseURL!).origin
      ? r.continue()
      : r.abort()
  })
})

test('the header search finds post content, as WordPress search does', async ({ page }) => {
  await page.goto(mount + '/membership/')
  await page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Search Post 64' })
  // Words from an article's body, not from any menu label.
  await dialog.getByRole('searchbox').fill('Northern Arizona University')
  await expect(dialog.getByRole('status')).toHaveText('1 result')
  const result = dialog.getByRole('link', { name: '2019 Boys State' })
  await expect(result).toHaveAttribute('href', mount + '/2019-boys-state/')
  await expect(dialog.getByRole('listitem')).toContainText('Northern Arizona University')

  // WordPress lists title matches first, then the newest pages.
  await dialog.getByRole('searchbox').fill('meeting')
  const titles = dialog.getByRole('listitem').getByRole('link')
  await expect(titles.first()).toHaveText(
    'PRESS RELEASE: Announcement of Meeting Time Change: 1630hrs'
  )
  await expect(titles.nth(1)).toHaveText('Monthly Meetings')

  await dialog.getByRole('searchbox').fill('zzzz-no-such-word')
  await expect(dialog.getByRole('status')).toHaveText('No results found.')

  await dialog.getByRole('searchbox').fill('boys state')
  await result.click()
  await expect(page).toHaveURL(new RegExp(mount + '/2019-boys-state/$'))
  await expect(dialog).toBeHidden()
})

test('a WordPress search address opens the search with its words', async ({ page }) => {
  await page.goto(mount + '/?s=poppy')
  const dialog = page.getByRole('dialog', { name: 'Search Post 64' })
  await expect(dialog.getByRole('searchbox')).toHaveValue('poppy')
  await expect(dialog.getByRole('link', { name: 'National Poppy Day' })).toHaveAttribute(
    'href',
    mount + '/national-poppy-day/'
  )
})

test('the menu still answers when the search index cannot load', async ({ page }) => {
  await page.route('**/post-64/search-index.json', (r) => r.abort())
  await page.goto(mount + '/membership/')
  await page.getByRole('banner').getByRole('button', { name: 'Search', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Search Post 64' })
  await dialog.getByRole('searchbox').fill('donate')
  await expect(dialog.getByRole('status')).toHaveText(
    'Site search is unavailable. Matching menu pages:'
  )
  await expect(dialog.getByRole('link', { name: 'Donate', exact: true })).toHaveAttribute(
    'href',
    mount + '/support-veterans/donate/'
  )
})
