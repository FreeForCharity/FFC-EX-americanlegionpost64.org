import { test, expect } from '@playwright/test'
import { testConfig } from './test.config'

const home = (process.env.NEXT_PUBLIC_BASE_PATH ?? '') + '/'

/**
 * Google Tag Manager (GTM) Tests
 *
 * These tests verify that Google Tag Manager is properly integrated:
 * 1. GTM script is loaded in the head section
 * 2. dataLayer is initialized
 * 3. GTM noscript fallback exists in body
 * 4. GTM ID is configured in the component
 *
 * Note: Test expectations use values from test.config.ts for easy customization
 */

test.describe('Google Tag Manager Integration', () => {
  test('should initialize dataLayer on page load', async ({ page }) => {
    await page.goto(home)
    await page.waitForLoadState('networkidle')

    // Check if dataLayer exists and is initialized
    // Next's lazyOnload script runs during idle time, which can follow network idle.
    await expect.poll(() => page.evaluate(() => Array.isArray(window.dataLayer))).toBe(true)
  })

  test('should load GTM script with correct ID', async ({ page }) => {
    await page.goto(home)
    await page.waitForLoadState('networkidle')

    // Check for GTM script element
    await expect(page.locator('script[id="gtm-script"]')).toHaveCount(1)

    // Verify script contains GTM initialization code
    const scriptContent = await page.locator('script[id="gtm-script"]').innerHTML()
    expect(scriptContent).toContain('googletagmanager.com/gtm.js')
    expect(scriptContent).toContain('dataLayer')
  })

  test('should have GTM noscript fallback in body', async ({ page }) => {
    await page.goto(home)

    // Check for noscript iframe element
    // We verify it exists in the HTML even though it won't render with JavaScript enabled
    const pageContent = await page.content()
    expect(pageContent).toContain('googletagmanager.com/ns.html')
    expect(pageContent).toContain('noscript')
  })

  test('should push events to dataLayer', async ({ page }) => {
    await page.goto(home)
    await page.waitForLoadState('networkidle')

    await expect.poll(() => page.evaluate(() => Array.isArray(window.dataLayer))).toBe(true)

    // Verify we can push events to dataLayer
    const canPushToDataLayer = await page.evaluate(() => {
      if (typeof window.dataLayer === 'undefined') return false

      const initialLength = window.dataLayer.length
      window.dataLayer.push({ event: 'test_event', test: true })
      return window.dataLayer.length > initialLength
    })

    expect(canPushToDataLayer).toBe(true)
  })

  test('should load GTM script after page interaction', async ({ page }) => {
    await page.goto(home)
    await page.waitForLoadState('networkidle')

    // The lazy script can run after network idle on a long document.
    await expect(page.locator('script[id="gtm-script"]')).toHaveCount(1)
    await expect.poll(() => page.evaluate(() => Array.isArray(window.dataLayer))).toBe(true)
  })

  test('Google may store nothing until the visitor agrees, or after they decline', async ({
    page,
  }) => {
    // Google reads its consent calls from the queue in order: what each one allows.
    const consent = () =>
      page.evaluate(() =>
        (window.dataLayer as unknown as Array<Record<number, unknown>>)
          .filter((entry) => entry[0] === 'consent')
          .map((entry) => {
            const state = entry[2] as Record<string, string>
            return [entry[1], state.analytics_storage, state.ad_storage].join(' ')
          })
      )
    await page.goto(home)
    expect(await consent()).toEqual(['default denied denied'])
    await page.getByRole('button', { name: 'Decline All' }).click()
    await expect.poll(consent).toEqual(['default denied denied', 'update denied denied'])
    await page.reload()
    await expect.poll(consent).toEqual(['default denied denied', 'update denied denied'])
    await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie preferences' }).click()
    await page.getByRole('checkbox', { name: 'Enable analytics cookies' }).press('Space')
    await page.getByRole('button', { name: 'Save Preferences' }).click()
    await expect.poll(async () => (await consent()).at(-1)).toBe('update granted denied')
  })

  test('should work with cookie consent system', async ({ page, context }) => {
    // Clear cookies and localStorage
    // Keep the newsletter pop-up's signed-up cookie from playwright.config.ts.
    await context.clearCookies({ name: /^(?!et_bloom_subscribed_to_)/ })
    await page.goto(home)
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    // Wait for cookie banner
    const banner = page.locator('[role="region"][aria-label="Cookie consent notice"]')
    await expect(banner).toBeVisible()

    // Accept all cookies
    await page.getByRole('button', { name: 'Accept All' }).click()

    // Verify dataLayer receives consent update event
    const hasConsentEvent = await page.evaluate(() => {
      if (typeof window.dataLayer === 'undefined') return false

      // Check if dataLayer has any consent-related events
      return window.dataLayer.some((item: { event?: string }) => item.event === 'consent_update')
    })

    expect(hasConsentEvent).toBe(true)
  })
})

test.describe('Google Tag Manager Configuration', () => {
  test('should load GTM script with configured ID', async ({ page }) => {
    // This test verifies that GTM loads with the configured ID from test.config.ts
    // The GTM_ID is configured in the component

    await page.goto(home)
    await page.waitForLoadState('networkidle')

    // GTM script should always be present with the configured ID
    await expect(page.locator('script[id="gtm-script"]')).toHaveCount(1)

    // Verify the script contains the correct GTM ID
    const scriptContent = await page.locator('script[id="gtm-script"]').innerHTML()
    expect(scriptContent).toContain(testConfig.googleTagManager.id)
  })
})
