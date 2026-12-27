import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  EU_CONSENT_REGIONS,
  CONSENT_WAIT_FOR_UPDATE_MS,
  CONSENT_MODE_BOOTSTRAP,
  updateGoogleConsent,
  type ConsentPreferences,
} from '../../src/lib/consent-mode'

describe('EU_CONSENT_REGIONS', () => {
  it('holds the 32 codes Google’s EU User Consent Policy covers, once each', () => {
    // 27 EU member states + IS/LI/NO (non-EU EEA) + GB + CH
    expect(new Set(EU_CONSENT_REGIONS).size).toBe(32)
    expect(EU_CONSENT_REGIONS).toHaveLength(32)
    expect(EU_CONSENT_REGIONS).toEqual(expect.arrayContaining(['DE', 'IS', 'LI', 'NO', 'GB', 'CH']))
    expect(EU_CONSENT_REGIONS).not.toContain('US')
  })
})

describe('CONSENT_MODE_BOOTSTRAP', () => {
  // Runs the real script and returns the consent defaults Google would read.
  function defaults(globalPrivacyControl?: boolean) {
    const fakeWindow: { dataLayer?: ArrayLike<unknown>[] } = {}
    new Function(
      'window',
      'navigator',
      'var dataLayer = window.dataLayer = [];' + CONSENT_MODE_BOOTSTRAP
    )(fakeWindow, { globalPrivacyControl })
    return fakeWindow
      .dataLayer!.filter((call) => call[0] === 'consent' && call[1] === 'default')
      .map((call) => call[2] as Record<string, unknown>)
  }

  it('denies the EEA, the UK and Switzerland first, then grants everyone else', () => {
    const [denied, granted, ...rest] = defaults()
    expect(rest).toEqual([])
    expect(denied).toMatchObject({
      region: EU_CONSENT_REGIONS,
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
    })
    expect(granted).not.toHaveProperty('region')
    expect(granted).toMatchObject({
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'denied',
    })
  })

  it('denies advertising everywhere under Global Privacy Control, and keeps analytics', () => {
    const [denied, granted] = defaults(true)
    expect(denied).toMatchObject({ analytics_storage: 'denied', ad_storage: 'denied' })
    expect(granted).toMatchObject({
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
    })
  })

  it('holds tags with wait_for_update on both default calls', () => {
    expect(CONSENT_WAIT_FOR_UPDATE_MS).toBe(500)
    expect(defaults().map((state) => state.wait_for_update)).toEqual([500, 500])
  })

  it('enables url_passthrough and ads_data_redaction', () => {
    expect(CONSENT_MODE_BOOTSTRAP).toContain("gtag('set', 'url_passthrough', true)")
    expect(CONSENT_MODE_BOOTSTRAP).toContain("gtag('set', 'ads_data_redaction', true)")
  })

  it('defines gtag as a function declaration sharing one dataLayer queue', () => {
    expect(CONSENT_MODE_BOOTSTRAP).toContain('window.dataLayer = window.dataLayer || []')
    expect(CONSENT_MODE_BOOTSTRAP).toContain('function gtag(){dataLayer.push(arguments);}')
  })
})

describe('root layout consent bootstrap ordering', () => {
  // The layout is a server component excluded from jest rendering (font
  // imports), so assert on its source: the consent-mode bootstrap <script> must
  // be emitted in <head> BEFORE <GoogleTagManager />, or the consent defaults
  // would arrive after the Google tags initialise.
  const layoutSource = readFileSync(join(process.cwd(), 'src/app/layout.tsx'), 'utf8')

  // Whitespace/quote-tolerant patterns: quote style, spacing, or import
  // reordering must not fail these tests while the behavior stays correct.
  const bootstrapImportRe =
    /import\s*\{[^}]*\bCONSENT_MODE_BOOTSTRAP\b[^}]*\}\s*from\s*['"]@\/lib\/consent-mode['"]/
  const bootstrapEmitRe =
    /dangerouslySetInnerHTML\s*=\s*\{\{\s*__html:\s*CONSENT_MODE_BOOTSTRAP\s*\}\}/
  const gtmElementRe = /<GoogleTagManager\s*\/>/

  it('imports the bootstrap from the consent-mode lib', () => {
    expect(layoutSource).toMatch(bootstrapImportRe)
  })

  it('emits the bootstrap script before <GoogleTagManager />', () => {
    const bootstrapMatch = bootstrapEmitRe.exec(layoutSource)
    const gtmMatch = gtmElementRe.exec(layoutSource)
    expect(bootstrapMatch).not.toBeNull()
    expect(gtmMatch).not.toBeNull()
    expect(bootstrapMatch!.index).toBeLessThan(gtmMatch!.index)
  })
})

describe('updateGoogleConsent', () => {
  afterEach(() => {
    delete window.gtag
  })

  const allGranted: ConsentPreferences = {
    necessary: true,
    functional: true,
    analytics: true,
    marketing: true,
  }

  it('does nothing (and does not throw) when gtag is absent', () => {
    expect(() => updateGoogleConsent(allGranted)).not.toThrow()
  })

  it('maps analytics to analytics_storage and marketing to the ad signals', () => {
    const gtag = jest.fn()
    window.gtag = gtag
    updateGoogleConsent({ necessary: true, functional: true, analytics: true, marketing: false })
    expect(gtag).toHaveBeenCalledWith('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      personalization_storage: 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
    })
  })

  it('accepting everything grants ad storage but never ad personalization', () => {
    const gtag = jest.fn()
    window.gtag = gtag
    updateGoogleConsent(allGranted)
    expect(gtag.mock.calls[0][2]).toMatchObject({
      analytics_storage: 'granted',
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'denied',
      personalization_storage: 'denied',
    })
  })

  it('keeps advertising denied under Global Privacy Control, even after Accept All', () => {
    Object.defineProperty(window.navigator, 'globalPrivacyControl', {
      value: true,
      configurable: true,
    })
    try {
      const gtag = jest.fn()
      window.gtag = gtag
      updateGoogleConsent(allGranted)
      expect(gtag.mock.calls[0][2]).toMatchObject({
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
      })
    } finally {
      delete (window.navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl
    }
  })

  it('always grants security_storage, even on full decline', () => {
    const gtag = jest.fn()
    window.gtag = gtag
    updateGoogleConsent({
      necessary: true,
      functional: false,
      analytics: false,
      marketing: false,
    })
    expect(gtag).toHaveBeenCalledWith(
      'consent',
      'update',
      expect.objectContaining({
        analytics_storage: 'denied',
        functionality_storage: 'denied',
        security_storage: 'granted',
      })
    )
  })
})
