import { socialMetadata } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageBody, PageHeader } from '@/components/ui/page-shell'

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Cookie Policy for American Legion Post 64',
  alternates: { canonical: '/cookie-policy/' },
  ...socialMetadata('/cookie-policy/', '/home/privacy-policy/'),
}

// Verbatim cookie section from Post 64’s published Privacy Policy.
export default function CookiePolicy() {
  return (
    <main>
      <PageHeader eyebrow="American Legion Post 64" title="Cookie Policy" />
      <PageBody>
        <h2 className="text-2xl font-bold">
          Cookies, Web Beacons, And Other Tracking Technologies
        </h2>
        <p>
          As with many other websites, software services, and mobile applications, The American
          Legion Post 64 may automatically collect certain non-personally identifiable information
          and data through the use of “cookies,” “web beacons,” and other tracking technologies.
          Cookies are small pieces of data used by websites and software services to identify repeat
          users, facilitate the user’s ongoing logins and access to a software service or website,
          and facilitate use of the software service or website. Web beacons are transparent pixel
          images that are used in collecting information about website usage, email response and
          tracking.
        </p>
        <p>
          We use cookies, web beacons, and other tracking technologies to provide the Services,
          enhance functionality on our website (e.g., user ID and password prompts, and event
          registrations), and aggregate data about traffic to our Services. These cookies may be
          delivered in a first-party or third-party context in connection with one of our Service
          Providers. The American Legion Post 64 may also use cookies and web beacons in association
          with emails delivered to you by The American Legion Post 64. Our Services may also capture
          technical information about visits to and users of our Services, such as: Internet domain
          names and host names, IP addresses, browser and operating system information, clickstream
          patterns, access information, user-agent, HTTP referrer, last URL requested by the user,
          client-side, and server-side clickstream. We may use this information to analyze general
          traffic patterns and to perform routine system maintenance.
        </p>
        <p>
          You have many choices with regards to the management of cookies on your computer. All
          major browsers now allow you to block or delete cookies from your system. To learn more
          about your ability to manage cookies and web beacons, please consult the privacy features
          in your browser.
        </p>
        <p>
          <Link href="/home/privacy-policy/#cookies" className="underline">
            Cookies in the Post’s published privacy policy
          </Link>
          {' · '}
          <Link href="/privacy-policy" className="underline">
            Privacy Policy
          </Link>
        </p>
      </PageBody>
    </main>
  )
}
