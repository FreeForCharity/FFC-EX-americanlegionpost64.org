import Link from 'next/link'
import { socialMetadata } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import { PageHeader, PageBody } from '@/components/ui/page-shell'
import { postInfo } from '@/lib/post-info'

export const metadata: Metadata = {
  title: 'Leadership',
  description:
    'Meet the officers and Veteran Service Officer of American Legion Post 64 in Ahwatukee, Phoenix, Arizona.',
  alternates: { canonical: '/leadership/' },
  ...socialMetadata('/leadership/', '/membership/members-resources/'),
}

export default function LeadershipPage() {
  return (
    <main>
      <PageHeader
        eyebrow="Officers & Service"
        title="Post 64 Leadership"
        intro="Who leads Ahwatukee Post 64, and how to reach them."
      />
      <PageBody>
        <p>
          <Link
            className="underline font-bold text-[#8b1024]"
            href="/membership/members-resources/"
          >
            Chain of command contacts and member resources
          </Link>
        </p>
        <section aria-labelledby="post-officers">
          <h2 id="post-officers" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            Post Officers
          </h2>
          <p>
            The Post’s members elect its officers. The{' '}
            <Link className="underline" href={postInfo.officersPage}>
              Executive Committee page
            </Link>{' '}
            says what each officer does and who holds the office.
          </p>
          <p>
            To reach any of them, call the Post at{' '}
            <a href={postInfo.phone.href} className="text-[#b71c1c] font-semibold">
              {postInfo.phone.label}
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="vso-role">
          <h2 id="vso-role" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            About the Veteran Service Officer (VSO)
          </h2>
          <p>
            The Veteran Service Officer helps veterans and their families find information about
            Department of Veterans Affairs (VA) benefits.
          </p>
          <p>
            If you or a loved one needs help understanding or filing for VA benefits, please call
            the Post and ask for the VSO.
          </p>
        </section>

        <section aria-labelledby="get-involved">
          <h2 id="get-involved" className="text-2xl md:text-3xl font-bold text-[#0a2647]">
            Want to Get Involved?
          </h2>
          <p>Call the Post to ask about committee work or volunteering.</p>
        </section>
      </PageBody>
    </main>
  )
}
