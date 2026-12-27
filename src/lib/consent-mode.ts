// Google Consent Mode v2 defaults, as in FFC's site template
// (FFC-IN-FFC_Single_Page_Template, src/lib/consent-mode.ts).
//
// Google's EU User Consent Policy requires opt-IN consent before setting
// cookies or reading identifiers for visitors in the EEA, the UK and
// Switzerland. Everywhere else storage starts GRANTED, so measurement is
// complete from the first pageview and stops when a visitor declines:
//
//   - Outside EEA/UK/CH  → granted immediately; declining flips storage to
//                          denied and deletes what was set.
//   - Inside EEA/UK/CH   → denied until the visitor accepts. The tags still
//                          load and send COOKIELESS pings.
//
// Google picks the default from the visitor's IP address; that is documented
// Consent Mode behavior for the `region` parameter.
//
// A browser sending Global Privacy Control has advertising denied everywhere,
// whatever its banner choice. Ads are never personalized.
//
// NON-Google scripts do not speak Consent Mode, so they do NOT get the
// permissive default: Microsoft Clarity loads only on an explicit analytics
// grant and the Meta Pixel only on an explicit marketing grant, everywhere in
// the world. See src/components/cookie-consent/index.tsx.
//
// The template also has a "Do Not Sell or Share" footer control, which this
// site does not carry: Cookie preferences in the footer turns marketing off.

/**
 * ISO 3166 region codes where Google's EU User Consent Policy applies:
 * the 27 EU member states + the 3 non-EU EEA states (IS, LI, NO), plus
 * the UK (GB) and Switzerland (CH).
 */
export const EU_CONSENT_REGIONS =
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(
    ' '
  )

/**
 * Milliseconds tags wait for a `consent update` before firing with the
 * default state. 500ms is Google's documented starting point: long enough
 * for a returning visitor's stored choice to be applied, short enough not to
 * meaningfully delay the first hit.
 */
export const CONSENT_WAIT_FOR_UPDATE_MS = 500

/**
 * The inline bootstrap that must execute BEFORE any Google tag loads.
 *
 * Two `consent default` calls, in Google's documented order: the
 * region-scoped denial first, then the global grant. Region-specific settings
 * always take precedence over the unscoped one. Both wait, because Tag Manager
 * loads from the layout: without it a returning visitor's stored decline could
 * arrive after the tags had started under the granted default.
 *
 * `url_passthrough` keeps click ids flowing through navigation while cookies
 * are denied, and `ads_data_redaction` strips ad identifiers while
 * `ad_storage` is denied. Neither does anything once consent is granted.
 *
 * Declared as a function declaration so `gtag` lands on `window` and every
 * later caller shares one queue.
 */
export const CONSENT_MODE_BOOTSTRAP = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  'ad_storage': 'denied',
  'ad_user_data': 'denied',
  'ad_personalization': 'denied',
  'analytics_storage': 'denied',
  'functionality_storage': 'granted',
  'personalization_storage': 'denied',
  'security_storage': 'granted',
  'wait_for_update': ${CONSENT_WAIT_FOR_UPDATE_MS},
  'region': ${JSON.stringify(EU_CONSENT_REGIONS)}
});
gtag('consent', 'default', {
  'ad_storage': navigator.globalPrivacyControl === true ? 'denied' : 'granted',
  'ad_user_data': navigator.globalPrivacyControl === true ? 'denied' : 'granted',
  'ad_personalization': 'denied',
  'analytics_storage': 'granted',
  'functionality_storage': 'granted',
  'personalization_storage': 'denied',
  'security_storage': 'granted',
  'wait_for_update': ${CONSENT_WAIT_FOR_UPDATE_MS}
});
gtag('set', 'url_passthrough', true);
gtag('set', 'ads_data_redaction', true);
`.trim()

/** The consent categories the cookie banner exposes. */
export interface ConsentPreferences {
  necessary: boolean
  functional: boolean
  analytics: boolean
  marketing: boolean
}

declare global {
  interface Window {
    // gtag's real signature is variadic and untyped by design (it proxies
    // straight into dataLayer as an arguments object).
    gtag?: (...args: unknown[]) => void
  }
}

/** Whether the browser sends Global Privacy Control, an opt-out of ad sharing. */
export function hasGlobalPrivacyControl(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ===
      true
  )
}

/**
 * Push a Consent Mode `update` reflecting the visitor's actual choice.
 *
 * This runs on every banner interaction AND on page load when a stored
 * choice exists. For an EEA/UK/CH visitor it is what lifts the regional
 * default from denied to granted; for everyone else it matters when they
 * DECLINE, at which point storage flips to denied and GA4 falls back to
 * cookieless pings.
 */
export function updateGoogleConsent(prefs: ConsentPreferences): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return

  const analytics = prefs.analytics ? 'granted' : 'denied'
  const marketing = prefs.marketing && !hasGlobalPrivacyControl() ? 'granted' : 'denied'

  window.gtag('consent', 'update', {
    analytics_storage: analytics,
    ad_storage: marketing,
    ad_user_data: marketing,
    ad_personalization: 'denied',
    personalization_storage: 'denied',
    functionality_storage: prefs.functional ? 'granted' : 'denied',
    security_storage: 'granted',
  })
}
