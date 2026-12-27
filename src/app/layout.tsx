import { previewImages } from '@/lib/post-64-previews'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import SiteFrame from '@/components/SiteFrame'
import CookieConsent from './../components/cookie-consent'
import GoogleTagManager from './../components/google-tag-manager'
import { CONSENT_MODE_BOOTSTRAP } from '@/lib/consent-mode'
import {
  openSans,
  lato,
  raleway,
  faustina,
  cantataOne,
  faunaOne,
  montserrat,
  cinzel,
} from '@/lib/fonts'
import { assetPath } from '@/lib/assetPath'

// The static export emits the Post 64 mark at /icon.svg for both uses.
const postIcon = { url: assetPath('/icon.svg'), type: 'image/svg+xml' }

export const metadata: Metadata = {
  metadataBase: new URL('https://americanlegionpost64.org'),
  title: {
    default: 'American Legion Post 64 | Ahwatukee, Phoenix, AZ',
    template: '%s | American Legion Post 64',
  },
  description:
    "American Legion Post 64 is Ahwatukee's only local veterans' organization — Veterans Helping Veterans while strengthening the community around us.",
  keywords: [
    'American Legion',
    'Post 64',
    'Ahwatukee',
    'Phoenix',
    'Arizona veterans',
    'veterans organization',
    'VA benefits',
    'Be the One',
    'veterans helping veterans',
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: 'https://americanlegionpost64.org/',
    siteName: 'American Legion Post 64',
    title: 'American Legion Post 64 | Ahwatukee, Phoenix, AZ',
    description:
      "Ahwatukee's only local veterans' organization. Veterans Helping Veterans since 1919.",
    images: previewImages('/'),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'American Legion Post 64 | Ahwatukee',
    description: 'Veterans Helping Veterans while strengthening the community around us.',
    images: previewImages('/').slice(0, 1),
  },
  icons: { icon: postIcon, apple: postIcon },
  manifest: assetPath('/site.webmanifest'),
}

export const viewport: Viewport = {
  themeColor: '#0a2540',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        {/* Must run before any Google tag: it says what Google may store before
            the visitor answers the cookie notice. See src/lib/consent-mode.ts. */}
        <script dangerouslySetInnerHTML={{ __html: CONSENT_MODE_BOOTSTRAP }} />
        <GoogleTagManager />
      </head>
      <body
        className={[
          'antialiased',
          openSans.variable,
          lato.variable,
          raleway.variable,
          faustina.variable,
          cantataOne.variable,
          faunaOne.variable,
          montserrat.variable,
          cinzel.variable,
        ].join(' ')}
        suppressHydrationWarning={true}
      >
        {/* No GTM <noscript> frame, as in FFC's template: without JavaScript there is
            no consent default, so it would reach Google whatever the visitor's region. */}
        <a
          href="#main"
          className="fixed top-2 left-2 z-[60] -translate-y-[150%] rounded bg-white px-4 py-2 text-black shadow-lg focus:translate-y-0 focus:outline-2 focus:outline-offset-2 focus:outline-white"
        >
          Skip to main content
        </a>
        <SiteFrame copyrightYear={new Date().getFullYear()}>{children}</SiteFrame>
        <CookieConsent />
      </body>
    </html>
  )
}
