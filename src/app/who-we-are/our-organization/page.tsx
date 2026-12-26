import { previewImages } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import Image from 'next/image'
import { PostLink } from '@/components/post-64/PostLink'
import { FooterCopy } from '@/components/post-64/FooterCopy'
import { SocialLinks } from '@/components/post-64/PostNavigation'
import { postFonts } from '@/components/post-64/PostFonts'
import { Newsletter } from '@/components/post-64/Newsletter'
import { assetPath } from '@/lib/assetPath'
import styles from './Organization.module.css'

const organizationPath = '/who-we-are/our-organization/'
const description =
  'Ahwatukee Post 64 of the American Legion was founded in 1993 and has been the only local veteran organization in the Ahwatukee since that time, We have a long standing the the Ahwatukee community and the Ahwatukee Recreation Center has graciously allowed the post to utilize their venue and service.'

const title = 'Our Organization | Ahwatukee American Legion'
// Keep the source page's preview text and flagpole image separate from the visible hero.
const summary =
  'Our Organization Ahwatukee Post 64 of the American Legion was founded in 1993 and has been the only local veteran organization in the Ahwatukee since that t ...'
const socialPreview = {
  title,
  description: summary + ' 2025-03-19',
  images: previewImages(organizationPath),
}

export const metadata: Metadata = {
  title: { absolute: title },
  description: summary,
  alternates: { canonical: organizationPath },
  openGraph: { ...socialPreview, url: organizationPath, type: 'website' },
  twitter: { ...socialPreview, card: 'summary_large_image' },
}

const branches = [
  ['Marines', 'marines.webp', 'https://www.marines.mil/'],
  ['Army', 'army.webp', 'https://www.army.mil/'],
  ['Navy', 'navy.webp', 'https://www.navy.mil/'],
  ['Air Force', 'air-force.gif', 'https://www.af.mil/'],
  ['Coast Guard', 'coast-guard.webp', 'https://www.uscg.mil/'],
  ['Space Force', 'space-force.webp', 'https://www.spaceforce.mil/'],
] as const

function Award({
  title,
  caption,
  photo,
  alt,
  width,
  height,
}: {
  title: string
  caption: string
  photo: string
  alt: string
  width: number
  height: number
}) {
  return (
    <section className={styles.award}>
      <h3>{title}</h3>
      <p>{caption}</p>
      <Image src={assetPath('/Images/post-64/' + photo)} alt={alt} width={width} height={height} />
    </section>
  )
}

export default function OrganizationPage() {
  return (
    <main className={postFonts + ' ' + styles.page}>
      <div className={styles.hero}>
        <Image src={assetPath('/Images/post-64/organization.webp')} alt="" fill loading="eager" />
        <h1>Our Organization</h1>
        <p>{description}</p>
      </div>

      <div className={styles.columns}>
        <div>
          <section className={styles.intro} id="gathering">
            <h2>American Legion Post 64 – Ahwatukee, Arizona</h2>
            <p>
              <em>Ahwatukee Legion Post 64</em> proudly serves the veterans, service members, and
              families of the Ahwatukee and Greater Phoenix communities. As a nomad post, we bring
              the Legion’s values of service, camaraderie, and commitment to wherever our members
              and veterans need us most.
            </p>
            <p>
              Our Post is a welcoming place where veterans can come together, share experiences,
              find mentorship, and access the many resources available to those who have served.
              From helping veterans navigate <em>VA benefits and healthcare</em> to offering{' '}
              <em>career assistance, community volunteer programs, and ceremonial honors</em>, Post
              64 is dedicated to continuing the mission of service—both to veterans and to our
              community.
            </p>
            <p>
              If you’re a veteran, active-duty service member, or family member looking to connect,
              we’d love to hear from you. Whether you’d like to attend a meeting, volunteer, or
              learn more about what the American Legion can offer, we’re here to help.
            </p>
          </section>

          <section className={styles.involved}>
            <h2>Stay Involved:</h2>
            <p>
              Check our{' '}
              <PostLink href="/project/post-64-calendar/" target="_blank" rel="noopener noreferrer">
                Post Calendar
              </PostLink>{' '}
              for details on upcoming meetings, social events, and volunteer opportunities. Stay
              connected through our{' '}
              <PostLink
                href="/newsroom/post-64s-monthly-newsletter/"
                target="_blank"
                rel="noopener noreferrer"
              >
                newsletter
              </PostLink>{' '}
              to receive the latest updates on{' '}
              <strong>
                <i>veteran resources, local programs, and community outreach events.</i>
              </strong>
            </p>
            <p>
              At <PostLink href="/">American Legion Post 64</PostLink>, we are more than a veterans’
              organization —{' '}
              <strong>
                <i>
                  we are a family united by service, honor, and a shared commitment to giving back.
                </i>
              </strong>
            </p>
          </section>

          <Award
            title="Honors & Awards Given to Post 64 Commander"
            caption="2025-2026 Department Commander Visit to Post 64 for Appreciation"
            photo="commander-visit.webp"
            alt="Two Legion representatives standing in front of the U.S. flag"
            width={408}
            height={306}
          />
          <Award
            title="Honoring Our Sister Post Guadalupe, AZ Post 124"
            caption="2025-2026 VSO/CHAPLAIN visit to speak with Post 64"
            photo="guadalupe-visit.webp"
            alt="Two people shaking hands at the Post 64 lectern"
            width={272}
            height={363}
          />
        </div>
        <div id="honors">
          <Award
            title="Certificates Of Achievement & Awards to POST 64:"
            caption="2024 Certificate of Achievement"
            photo="certificate.webp"
            alt="Post 64 achieved at least 100% membership for 2024. Arizona District 12 Commander Gerald “Voodoo” Valle signed the certificate on March 17, 2024."
            width={495}
            height={380}
          />
          <Award
            title="Certificates Of Achievement & Awards to Post Members"
            caption="2024-2025 Certificates of Achievement to Leadership for Assistance In Prior Year Of Service"
            photo="member-award.webp"
            alt="Two Legion members displaying a certificate in a blue folder"
            width={360}
            height={480}
          />
          <Award
            title="Certificates Of Achievement & Awards to Prior Commanders"
            caption="2023-2024 Certificates of Achievement to Leadership for Assistance In Prior Year Of Service"
            photo="past-commander.webp"
            alt="Commander Award plaque inscribed with the name Brenda Smull"
            width={272}
            height={278}
          />
        </div>
        <section className={styles.contacts}>
          <h2>Contact Information:</h2>
          <p>American Legion Post 64 – Ahwatukee, AZ</p>
          <p>
            Phone: <a href="tel:+19288300085">928-830-0085</a>
            <br />
            call/msg
          </p>
          <p>
            Email:{' '}
            <a href="mailto:admin@americanlegionpost64.org">admin@americanlegionpost64.org</a>
          </p>
        </section>
        <section className={styles.contacts}>
          <h2>Connect With Us Online:</h2>
          <p>
            Stay informed about upcoming meetings, community projects, and veteran resources by
            following us on social media:
          </p>
          <ul>
            <li>Facebook: facebook.com/AmericanLegionPost64</li>
            <li>
              Instagram:
              <br />
              instagram.com/AmericanLegionPost64
            </li>
            <li>
              Twitter/X:
              <br />
              twitter.com/ALPost64
            </li>
            <li>
              LinkedIn:
              <br />
              linkedin.com/company/american-legion-post-64
            </li>
          </ul>
          <SocialLinks accounts />
        </section>
      </div>
      <PostLink className={styles.back} href="/who-we-are/">
        Who We Are
      </PostLink>

      <section className={styles.branches}>
        <h2>Military Branches</h2>
        <p>Marines - Army - Navy - Air Force - Coast Guard - Space Force</p>
        <ul>
          {branches.map(([name, image, url]) => (
            <li key={name}>
              <a
                href={url}
                target={name === 'Marines' ? '_blank' : undefined}
                rel={name === 'Marines' ? 'noopener noreferrer' : undefined}
              >
                <Image
                  src={assetPath('/Images/post-64/' + image)}
                  width={225}
                  height={225}
                  alt={name}
                />
              </a>
            </li>
          ))}
        </ul>
      </section>
      <div className={styles.sign}>
        <Image src={assetPath('/Images/post-64/ahwatukee.webp')} alt="" fill />
        <h2>We’ve Been Helping Veterans in the Ahwatukee Community for Over 32 Years!</h2>
      </div>
      <FooterCopy id="who-we-are--our-organization--footer-copy" />
      {/* Where the live page ends its content, before the theme footer. */}
      <span className="et_bloom_bottom_trigger" />
      <Newsletter path="/who-we-are/our-organization/" />
    </main>
  )
}
