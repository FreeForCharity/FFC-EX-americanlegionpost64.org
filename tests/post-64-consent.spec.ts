import { expect, test } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

for (const width of [390, 1366]) {
  test(
    'cookie preferences keep keyboard focus and can be reopened at ' + width,
    async ({ page, baseURL }) => {
      test.setTimeout(90_000)
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      const thirdParty: string[] = []
      await page.route('**/*', (request) => {
        const url = new URL(request.request().url())
        if (request.request().method() === 'GET' && url.origin === new URL(baseURL!).origin)
          return request.continue()
        thirdParty.push(url.href)
        return request.abort()
      })
      await page.goto(mount + '/contact/')
      const customize = page.getByRole('button', { name: 'Customize' })
      const notice = page.getByRole('region', { name: 'Cookie consent notice' })
      const modal = page.getByRole('dialog', { name: 'Cookie Preferences' })
      const initial = modal.getByRole('checkbox', { name: 'Enable analytics cookies' })
      const cancel = modal.getByRole('button', { name: 'Cancel' })
      const reopen = page
        .getByRole('contentinfo')
        .getByRole('button', { name: 'Cookie preferences' })
      await expect(notice).toBeVisible()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Shift+Tab')
      await expect(customize).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(initial).toBeFocused()
      await expect(modal).not.toContainText(
        /Microsoft Forms|HubSpot|Services: Meta Pixel|We use Google Analytics/
      )
      await expect(modal).toContainText(/Outlook, YouTube and Zeffy/)
      await page.keyboard.press('Shift+Tab')
      await expect(cancel).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(initial).toBeFocused()
      await page.keyboard.press('Space')
      await expect(initial).toBeChecked()
      await page.keyboard.press('Escape')
      await expect(customize).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(initial).not.toBeChecked()
      await cancel.click()
      await expect(customize).toBeFocused()
      await notice.getByRole('button', { name: 'Decline All' }).click()
      await expect(notice).toHaveCount(0)
      await reopen.focus()
      await page.keyboard.press('Enter')
      await expect(initial).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(reopen).toBeFocused()
      await expect(notice).toHaveCount(0)
      await page.keyboard.press('Enter')
      await initial.press('Space')
      await modal.getByRole('checkbox', { name: 'Enable marketing cookies' }).press('Space')
      await modal.getByRole('button', { name: 'Save Preferences' }).click()
      await expect(reopen).toBeFocused()
      await expect(modal).toHaveCount(0)
      const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cookie-consent')!))
      expect(stored).toMatchObject({ analytics: true, marketing: true })
      const events = await page.evaluate(() =>
        window.dataLayer.filter((entry) => entry.event === 'consent_update')
      )
      expect(events).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ analytics_consent: 'denied', marketing_consent: 'denied' }),
          expect.objectContaining({ analytics_consent: 'granted', marketing_consent: 'granted' }),
        ])
      )
      await page.reload()
      await expect(notice).toHaveCount(0)
      await reopen.click()
      await expect(initial).toBeChecked()
      await cancel.click()
      await expect(reopen).toBeFocused()
      expect(thirdParty.filter((url) => /(?:[=/]|G-)X{6,}/i.test(url))).toEqual([])
      if (!process.env.NEXT_PUBLIC_META_PIXEL_ID)
        expect(thirdParty.some((url) => url.includes('fbevents.js'))).toBe(false)
    }
  )
}
