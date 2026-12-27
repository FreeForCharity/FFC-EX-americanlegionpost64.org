'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { hasGlobalPrivacyControl, updateGoogleConsent } from '@/lib/consent-mode'

// The separately configured GTM bootstrap remains in the site layout.
// Optional trackers need both consent and a real, configured public identifier.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim()
const CLARITY_PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim()

// Define type for GTM dataLayer events
interface DataLayerEvent {
  event: string
  [key: string]: string | number | boolean | undefined
}

// Extend Window interface to include dataLayer and openCookiePreferences
declare global {
  interface Window {
    dataLayer: DataLayerEvent[]
    openCookiePreferences?: (trigger?: HTMLElement) => void
  }
}

interface CookiePreferences {
  necessary: boolean
  functional: boolean
  analytics: boolean
  marketing: boolean
}

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false)
  const [showPreferences, setShowPreferences] = useState(false)
  const [preferences, setPreferences] = useState<CookiePreferences>({
    necessary: true, // Always true, cannot be changed
    functional: true, // Always true, cannot be changed - includes Zeffy donation forms
    analytics: false,
    marketing: false,
  })
  const [savedPreferencesBackup, setSavedPreferencesBackup] =
    useState<CookiePreferences>(preferences)
  const modalRef = useRef<HTMLDialogElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const loadGoogleAnalytics = useCallback(() => {
    if (
      !GA_MEASUREMENT_ID ||
      !/^G-[a-z0-9]+$/i.test(GA_MEASUREMENT_ID) ||
      /^G-X+$/i.test(GA_MEASUREMENT_ID)
    )
      return
    if (
      typeof window !== 'undefined' &&
      !document.querySelector('script[src*="googletagmanager.com/gtag"]')
    ) {
      const gaScript = document.createElement('script')
      gaScript.async = true
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
      document.head.appendChild(gaScript)

      const gaConfigScript = document.createElement('script')
      const secureFlag =
        typeof window !== 'undefined' && window.location.protocol === 'https:' ? ';Secure' : ''
      gaConfigScript.textContent = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${GA_MEASUREMENT_ID}', {
          'anonymize_ip': true,
          'cookie_flags': 'SameSite=Lax${secureFlag}'
        });
      `
      document.head.appendChild(gaConfigScript)
    }
  }, [])

  const loadMetaPixel = useCallback(() => {
    if (!META_PIXEL_ID || !/^\d+$/.test(META_PIXEL_ID)) return
    if (typeof window !== 'undefined' && !document.querySelector('script[src*="fbevents.js"]')) {
      const fbScript = document.createElement('script')
      fbScript.textContent = `
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${META_PIXEL_ID}');
        fbq('track', 'PageView');
      `
      document.head.appendChild(fbScript)

      const fbNoScript = document.createElement('noscript')
      const img = document.createElement('img')
      img.height = 1
      img.width = 1
      img.style.display = 'none'
      img.src = `https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`
      fbNoScript.appendChild(img)
      document.body.appendChild(fbNoScript)
    }
  }, [])

  const loadMicrosoftClarity = useCallback(() => {
    if (
      !CLARITY_PROJECT_ID ||
      !/^[a-z0-9]+$/i.test(CLARITY_PROJECT_ID) ||
      /^X+$/i.test(CLARITY_PROJECT_ID)
    )
      return
    if (typeof window !== 'undefined' && !document.querySelector('script[src*="clarity.ms"]')) {
      const clarityScript = document.createElement('script')
      clarityScript.textContent = `
        (function(c,l,a,r,i,t,y){
          c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window, document, "clarity", "script", "${CLARITY_PROJECT_ID}");
      `
      document.head.appendChild(clarityScript)
    }
  }, [])

  // Google sets its cookies on the registrable domain (.example.org), and a cookie
  // is only removed by naming the domain it was set on, so try each parent domain.
  // Reached with a refusal, not only a withdrawal: outside the EEA, UK and Switzerland
  // Google's cookies are set before the visitor answers.
  const deleteTrackingCookies = useCallback((prefs: CookiePreferences) => {
    const present = document.cookie.split(';').map((cookie) => cookie.split('=')[0].trim())
    const names = [
      ...(prefs.analytics
        ? []
        : ['_ga', '_gid', '_clck', '_clsk', ...present.filter((name) => name.startsWith('_ga_'))]),
      // Google's advertising cookies by prefix: the full names depend on the ad and account.
      ...(prefs.marketing
        ? []
        : ['_fbp', 'fr', ...present.filter((name) => /^(_gcl_|_gac_)/.test(name))]),
    ]
    const labels = window.location.hostname.split('.')
    const domains = labels.slice(0, -1).map((_, i) => labels.slice(i).join('.'))
    for (const name of names) {
      const expired = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
      document.cookie = expired
      for (const domain of domains) document.cookie = `${expired} domain=${domain};`
    }
  }, [])

  const applyConsent = useCallback(
    (choice: CookiePreferences) => {
      // Set a cookie to indicate consent status with Secure flag (only on HTTPS)
      const cookieValue = JSON.stringify(choice)
      const secureFlag =
        typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : ''
      document.cookie = `cookie-consent=${encodeURIComponent(cookieValue)}; path=/; max-age=31536000; SameSite=Lax${secureFlag}`

      // Global Privacy Control turns marketing off here without changing the saved choice.
      const prefs = { ...choice, marketing: choice.marketing && !hasGlobalPrivacyControl() }
      deleteTrackingCookies(prefs)

      // Before the event below, so a tag that fires on it already sees this choice.
      updateGoogleConsent(prefs)

      // Push consent update to GTM dataLayer
      if (typeof window !== 'undefined') {
        window.dataLayer = window.dataLayer || []
        window.dataLayer.push({
          event: 'consent_update',
          functional_consent: prefs.functional ? 'granted' : 'denied',
          analytics_consent: prefs.analytics ? 'granted' : 'denied',
          marketing_consent: prefs.marketing ? 'granted' : 'denied',
        })
      }

      // Load scripts based on consent independently
      if (prefs.analytics) {
        loadGoogleAnalytics()
        loadMicrosoftClarity()
      }
      if (prefs.marketing) {
        loadMetaPixel()
      }
    },
    [deleteTrackingCookies, loadGoogleAnalytics, loadMetaPixel, loadMicrosoftClarity]
  )

  // Helper to load preferences from localStorage and update state
  const loadPreferencesFromLocalStorage = useCallback(() => {
    try {
      const consent = localStorage.getItem('cookie-consent')
      if (!consent) {
        setShowBanner(true)
        return
      }
      let savedPreferences: CookiePreferences
      try {
        savedPreferences = JSON.parse(consent)
      } catch {
        setShowBanner(true)
        return
      }

      // Validate the structure (functional is optional for backward compatibility)
      if (
        typeof savedPreferences === 'object' &&
        savedPreferences !== null &&
        typeof savedPreferences.necessary === 'boolean' &&
        typeof savedPreferences.analytics === 'boolean' &&
        typeof savedPreferences.marketing === 'boolean'
      ) {
        // Ensure functional is always true (for backward compatibility with old saved preferences)
        // Create a new object to avoid mutation
        const updatedPreferences: CookiePreferences = {
          ...savedPreferences,
          functional: true,
        }
        setPreferences(updatedPreferences)
        setSavedPreferencesBackup(updatedPreferences)
        applyConsent(updatedPreferences)
      } else {
        // Invalid data, show banner again
        setShowBanner(true)
      }
    } catch {
      // If localStorage is unavailable or data is corrupted, show banner
      setShowBanner(true)
    }
  }, [applyConsent])

  const handleCancelPreferences = useCallback(() => {
    // Restore the backed-up preferences
    setPreferences(savedPreferencesBackup)
    setShowPreferences(false)
  }, [savedPreferencesBackup])

  const openPreferences = useCallback((trigger?: HTMLElement) => {
    previousFocusRef.current = trigger ?? (document.activeElement as HTMLElement)
    setShowPreferences(true)
  }, [])

  useEffect(() => {
    window.openCookiePreferences = openPreferences
    // Load consent on mount only. Reopening the dialog does not grant consent again.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadPreferencesFromLocalStorage()
    return () => {
      delete window.openCookiePreferences
    }
  }, [loadPreferencesFromLocalStorage, openPreferences])

  useEffect(() => {
    const dialog = modalRef.current
    if (!showPreferences || !dialog) return
    // showModal makes the rest of the page inert, including the sticky banner.
    const launcher = previousFocusRef.current
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('input:enabled')?.focus()
    return () => {
      dialog.close()
      // Saving on the first visit removes the banner. The footer remains available.
      const target = launcher?.isConnected
        ? launcher
        : document.querySelector<HTMLElement>('footer [data-cookie-preferences]')
      target?.focus()
    }
  }, [showPreferences])

  const handleAcceptAll = () => {
    const allAccepted: CookiePreferences = {
      necessary: true,
      functional: true,
      analytics: true,
      marketing: true,
    }
    setPreferences(allAccepted)
    try {
      localStorage.setItem('cookie-consent', JSON.stringify(allAccepted))
    } catch (e) {
      // If localStorage is unavailable, continue anyway
      console.warn('Unable to save preferences to localStorage:', e)
    }
    applyConsent(allAccepted)
    setSavedPreferencesBackup(allAccepted)
    setShowBanner(false)
  }

  const handleDeclineAll = () => {
    const onlyNecessary: CookiePreferences = {
      necessary: true,
      functional: true, // Functional cookies (Zeffy) are always enabled for donations
      analytics: false,
      marketing: false,
    }
    setPreferences(onlyNecessary)
    try {
      localStorage.setItem('cookie-consent', JSON.stringify(onlyNecessary))
    } catch (e) {
      // If localStorage is unavailable, continue anyway
      console.warn('Unable to save preferences to localStorage:', e)
    }

    applyConsent(onlyNecessary)
    setSavedPreferencesBackup(onlyNecessary)
    setShowBanner(false)
  }

  const handleSavePreferences = () => {
    try {
      localStorage.setItem('cookie-consent', JSON.stringify(preferences))
    } catch (e) {
      // If localStorage is unavailable, continue anyway
      console.warn('Unable to save preferences to localStorage:', e)
    }
    applyConsent(preferences)
    setSavedPreferencesBackup(preferences)
    setShowBanner(false)
    setShowPreferences(false)
  }

  if (!showBanner && !showPreferences) return null

  return (
    <>
      {showPreferences && (
        <dialog
          ref={modalRef}
          id="cookie-preferences"
          className="fixed inset-0 m-0 h-dvh w-screen max-w-none max-h-none open:flex items-center justify-center bg-black/50 p-4 backdrop:bg-transparent"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
          onCancel={(event) => {
            event.preventDefault()
            handleCancelPreferences()
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return
            const controls = event.currentTarget.querySelectorAll<HTMLElement>(
              'input:enabled, button:enabled, a[href]'
            )
            const first = controls[0]
            const last = controls[controls.length - 1]
            if (event.shiftKey && event.target === first) {
              event.preventDefault()
              last.focus()
            } else if (!event.shiftKey && event.target === last) {
              event.preventDefault()
              first.focus()
            }
          }}
          onClick={(e) => {
            // Only close if clicking the overlay itself, not the modal content
            if (e.target === e.currentTarget) {
              handleCancelPreferences()
            }
          }}
        >
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto overscroll-contain">
            <div className="p-6">
              <h2 id="cookie-preferences-title" className="text-2xl font-bold text-gray-900 mb-4">
                Cookie Preferences
              </h2>
              <p className="text-gray-600 mb-6">
                Choose whether to allow optional analytics or marketing. You can change your choices
                from Cookie preferences in the footer.
              </p>

              {/* Necessary Cookies */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">Necessary Cookies</h3>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={preferences.necessary}
                      aria-label="Necessary cookies"
                      disabled
                      className="w-5 h-5 text-blue-600 bg-gray-300 rounded cursor-not-allowed"
                    />
                    <span className="ml-2 text-sm text-gray-600">Always Active</span>
                  </div>
                </div>
                <p className="text-sm text-gray-600">
                  We save your choices in this browser so the site remembers your cookie
                  preferences.
                </p>
              </div>

              {/* Functional Cookies */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">Functional Cookies</h3>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={preferences.functional}
                      aria-label="Functional cookies"
                      disabled
                      className="w-5 h-5 text-blue-600 bg-gray-300 rounded cursor-not-allowed"
                    />
                    <span className="ml-2 text-sm text-gray-600">Always Active</span>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  Embedded services may use cookies to display the public calendar, play videos and
                  open specific campaigns.
                </p>
                <p className="text-xs text-gray-600">These include Outlook, YouTube and Zeffy.</p>
              </div>

              {/* Analytics Cookies */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">Analytics Cookies</h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.analytics}
                      onChange={(e) =>
                        setPreferences({ ...preferences, analytics: e.target.checked })
                      }
                      className="sr-only peer"
                      aria-label="Enable analytics cookies"
                    />
                    <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  Allow optional analytics tools to measure how visitors use the site.
                </p>
              </div>

              {/* Marketing Cookies */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">Marketing Cookies</h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.marketing}
                      onChange={(e) =>
                        setPreferences({ ...preferences, marketing: e.target.checked })
                      }
                      className="sr-only peer"
                      aria-label="Enable marketing cookies"
                    />
                    <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <p className="text-sm text-gray-600 mb-2">
                  Allow optional marketing tools to measure visits and show relevant ads.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <button
                  onClick={handleSavePreferences}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  Save Preferences
                </button>
                <button
                  onClick={handleCancelPreferences}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </dialog>
      )}
      {showBanner && (
        <div
          id="cookie-banner"
          className="sticky bottom-0 z-50 bg-white border-t-2 border-gray-200 shadow-2xl"
          role="region"
          aria-label="Cookie consent notice"
        >
          <div className="max-w-7xl mx-auto p-4 sm:p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-2">We Value Your Privacy</h3>
                <p className="text-sm text-gray-600 mb-3">
                  We use cookies to improve your experience on our site, analyze traffic, and enable
                  certain features. By clicking &quot;Accept All&quot;, you consent to our use of
                  cookies for analytics and marketing purposes. You can manage your preferences or
                  decline non-essential cookies.
                </p>
                <div className="flex items-center gap-4 text-xs text-gray-600">
                  <Link href="/privacy-policy" className="text-blue-600 hover:underline">
                    Privacy Policy
                  </Link>
                </div>
              </div>
              <div className="flex flex-col min-[30rem]:flex-row gap-2 w-full md:w-auto">
                <button
                  onClick={handleDeclineAll}
                  className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-sm whitespace-nowrap"
                >
                  Decline All
                </button>
                <button
                  aria-haspopup="dialog"
                  onClick={(event) => openPreferences(event.currentTarget)}
                  className="px-6 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors text-sm whitespace-nowrap"
                >
                  Customize
                </button>
                <button
                  onClick={handleAcceptAll}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-sm whitespace-nowrap"
                >
                  Accept All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
