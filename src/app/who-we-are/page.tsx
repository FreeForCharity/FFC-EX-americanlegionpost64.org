import { previewImages } from '@/lib/post-64-previews'
import type { Metadata } from 'next'
import Image from 'next/image'
import { postFonts } from '@/components/post-64/PostFonts'
import { PostLink } from '@/components/post-64/PostLink'
import { FooterCopy } from '@/components/post-64/FooterCopy'
import { SocialLinks } from '@/components/post-64/PostNavigation'
import { wordpressTitle } from '@/components/post-64/PublicPage'
import { assetPath } from '@/lib/assetPath'
import { postInfo } from '@/lib/post-info'
import { WordPressForms } from '@/components/post-64/WordPressForms'
import { Newsletter } from '@/components/post-64/Newsletter'
import { loadZeffyCampaigns, zeffyEmbed } from '@/lib/post-64-zeffy'
import InformationDialog from './InformationDialog'
import { SectionMenu } from './SectionMenu'
import styles from './WhoWeAre.module.css'

const pagePath = '/who-we-are/'
// WordPress page-id of /who-we-are/ (body class page-id-987525295), sent with the form as WordPress does.
const wordpressPageId = '987525295'
const description =
  'Ahwatukee Community’s only local veteran organization, American Legion Post 64 is committed to supporting veterans and their families within the community while actively promoting suicide prevention through the Be the One campaign.'

export const metadata: Metadata = {
  title: { absolute: wordpressTitle(pagePath, 'Who We Are | Ahwatukee American Legion') },
  description,
  alternates: { canonical: pagePath },
  openGraph: {
    title: 'Who We Are | ' + postInfo.name,
    description,
    url: pagePath,
    images: previewImages(pagePath),
    type: 'website',
  },
  twitter: { card: 'summary_large_image', images: previewImages(pagePath).slice(0, 1) },
}

function Introduction() {
  return (
    <div className={styles.hero}>
      <div className={styles.welcome}>
        <Image src={assetPath('/Images/post-64/color-guard.webp')} fill alt="" loading="eager" />
        <h1>Who We Are</h1>
        <p>{description}</p>
        <a className={styles.button} href="#our-work">
          View Our Work
        </a>
      </div>
      <SectionMenu />
    </div>
  )
}

function OurWork() {
  return (
    <section className={styles.work} id="our-work" tabIndex={-1}>
      <div className={styles.flag}>
        <Image
          src={assetPath('/Images/post-64/flag-bearer.webp')}
          fill
          alt="A member of the Post 64 color guard carrying a flag"
        />
      </div>
      <div>
        <div className={styles.service}>
          <h2>American Legion Ahwatukee Post 64</h2>
          <div>
            <p>
              American Legion Post 64 is a patriotic veterans organization dedicated to serving
              veterans, servicemembers, and the surrounding community. As part of the The American
              Legion—established in 1919 by veterans returning from World War I—Post 64 carries
              forward a long-standing legacy of service, advocacy, and commitment to those who have
              worn the uniform.
            </p>
            <p>
              Post 64 is a welcoming and growing community of veterans with a distinguished heritage
              rooted in service. We strive to honor and support those who have selflessly defended
              our nation, while creating an environment where veterans can reconnect, find
              camaraderie, and rebuild the sense of brotherhood forged during military service.
            </p>
            <p>
              Our mission is simple and unwavering: <strong>{postInfo.mission}</strong>
            </p>
            <p>
              Post 64 is committed to providing a safe, inclusive space where all veterans and their
              families feel supported and valued. Through outreach, engagement, and direct
              assistance, we work to ensure no veteran stands alone.
            </p>
          </div>
          <div>
            <p>Our efforts focus on:</p>
            <ul>
              <li>Advocating for veterans’ benefits and access to earned resources</li>
              <li>Providing guidance and support through the VA claims process</li>
              <li>Honoring our fallen through military funeral honors and committal services</li>
              <li>Supporting youth programs that instill leadership, discipline, and patriotism</li>
              <li>Driving meaningful community impact through service and outreach</li>
            </ul>
            <p>
              Legion Post 64 is more than an organization—it is a thriving network of individuals
              who deeply understand and respect the sacrifices and unwavering commitment made by
              veterans and servicemembers. We remain dedicated to upholding the dignity of our
              nation, preserving the legacy of service, and ensuring that every veteran receives the
              recognition and support they deserve.
            </p>
            <a
              href="#Learn_More"
              className={styles.button}
              id="learn-more-link"
              aria-haspopup="dialog"
            >
              Learn More
            </a>
          </div>
        </div>
        <dl className={styles.numbers}>
          <div>
            <dt>Years Established</dt>
            <dd>30+</dd>
          </div>
          <div>
            <dt>Veterans Assisted</dt>
            <dd>1000&apos;s</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

function Generations() {
  return (
    <section className={styles.generations}>
      <div>
        <h2>Three Generations of Veterans</h2>
        <ul>
          <li>Vietnam Era</li>
          <li>Desert Storm Era</li>
          <li>OIF/OEF Era</li>
        </ul>
        <p>No matter the age differences, we can find camaraderie together.</p>
        <Image
          src={assetPath('/Images/post-64/be-the-one-blue.png')}
          width={480}
          height={126}
          alt="Be the One"
        />
      </div>
      <div>
        <Image
          src={assetPath('/Images/post-64/three-generations.webp')}
          width={860}
          height={627}
          alt="Three generations of veterans at Post 64. Photo Credit: Steve Smull"
        />
        <PostLink className={styles.button} href="/who-we-are/our-leadership/">
          Our Leadership
        </PostLink>
      </div>
    </section>
  )
}

function AboutTheLegion() {
  return (
    <div className={styles.panels}>
      <details name="legion" open>
        <summary>The American Legion Organization</summary>
        <p>
          The American Legion is the largest U.S. veterans’ organization with more than 1.6 million
          members who strengthen the nation through programs, services and advocacy for those who
          have served in the U.S. Armed Forces, youth and communities.
        </p>
      </details>
      <details name="legion">
        <summary>Advocating for Veterans Since 1919</summary>
        <p>
          Founded by an Act of Congress after World War I, The American Legion fiercely advocates
          for the unique needs of every generation of veterans, service members, and their families
          who pledge to protect our nation. Today, we are committed to destigmatizing mental health
          support, offering peer-to-peer resources, and empowering everyone to Be The One in the
          fight to end veteran suicide.
        </p>
      </details>
      <details name="legion">
        <summary>POW/MIA</summary>
        <p>
          The American Legion is committed to achieving a full accounting of all POW/MIAs from the
          Gulf War, Vietnam War, Cold War, Korean War and World War II. This means returning living
          POWs, the repatriation of their remains, or finding convincing evidence why neither of
          these is possible.
        </p>
        <p>
          The American Legion supports the continued declassification of all POW/MIA information,
          the strengthening of joint commissions with Russia, North Korea and China, and adequate
          resourcing of investigative efforts and field operations to resolve POW/MIA issues. The
          American Legion has also worked continuously with both Congress and DoD to improve the
          policies and programs for the accountability of missing persons. This includes urging the
          president and Congress to fully fund the Defense POW/MIA Accounting Office (DPMO) for its
          current and future mission of ensuring the accountability of U.S. servicemembers. The
          American Legion will continue to speak out and exert maximum pressure on both the
          administration and on Congress to fully account for America’s POW/MIAs.
        </p>
        <h3>National POW/MIA Recognition Day</h3>
        <p>
          For years, The American Legion supported a National POW/MIA Recognition Day, which is now
          recognized annually on the third Friday of September. This commemoration is set aside to
          honor the commitment and sacrifices made by this nation’s prisoners of war and those who
          are still missing in action, as well as their families.
        </p>
        <p>
          Until July 18, 1979, no commemoration was held to honor POW/MIAs. In the first year,
          Congress passed resolutions and the national ceremony was held at the National Cathedral
          in Washington. The 1st Tactical Squadron from Langley Air Force Base in Virginia flew the
          Missing Man formation. A poster was published by VA which contained only the letters
          POW/MIA. That continued until 1982, when a black and white drawing of a POW in captivity
          was used to show urgency of the situation.
        </p>
        <p>
          Every year, National POW/MIA Recognition Day legislation was introduced until 1985, when
          Congress determined that commemorative days would no longer be considered. The president
          now signs a proclamation each year.
        </p>
        <p>
          The National League of Families proposed the third Friday of September as a commemoration
          date. Most of the National POW/MIA Recognition Day ceremonies have taken place at the
          Pentagon. Now, they’re held throughout the nation and around the world on military
          installations, ships, schools, churches, etc. The focus is to ensure that America
          remembers its responsibility to stand behind those who serve it and to make sure that we
          do all that is possible to account for those who have not returned.
        </p>
        <h3>POW/MIA Empty Chair</h3>
        <p>
          Resolution 288, adopted at the 67th American Legion National Convention, calls for
          designating a POW/MIA Empty Chair at all official meetings of The American Legion as a
          physical symbol of the thousands of American POW/MIAs still unaccounted for from all wars
          and conflicts involving the United States.
        </p>
      </details>
      <details name="legion">
        <summary>Preamble to the Constitution</summary>
        <p>FOR GOD AND COUNTRY WE ASSOCIATE OURSELVES TOGETHER FOR THE FOLLOWING PURPOSES:</p>
        <ul>
          <li>To uphold and defend the Constitution of the United States of America;</li>
          <li>To maintain law and order;</li>
          <li>To foster and perpetuate a one hundred percent Americanism;</li>
          <li>To preserve the memories and incidents of our associations in all wars;</li>
          <li>To inculcate a sense of individual obligation to the community, state and nation;</li>
          <li>To combat the autocracy of both the classes and the masses;</li>
          <li>To make right the master of might;</li>
          <li>To promote peace and goodwill on earth;</li>
          <li>
            To safeguard and transmit to posterity the principles of justice, freedom and democracy;
          </li>
          <li>To consecrate and sanctify our comradeship by our devotion to mutual helpfulness.</li>
        </ul>
      </details>
      <details name="legion">
        <summary>Veterans Helping Veteran</summary>
        <PostLink href="/how-we-can-help/">How We Can Help</PostLink>
      </details>
      <PostLink className={styles.button} href="/who-we-are/our-mission/">
        Our Mission
      </PostLink>
    </div>
  )
}

function Community() {
  return (
    <div className={styles.community}>
      <section className={styles.contact}>
        <div>
          <h2>Contact Us:</h2>
          <a href="mailto:admin@americanlegionpost64.org">
            admin@
            <wbr />
            americanlegionpost64.org
          </a>
        </div>
        <div>
          <a href="#cotact_id" id="contact-link" className={styles.button} aria-haspopup="dialog">
            Online Contact Form
          </a>
        </div>
      </section>
      <section className={styles.legion}>
        <div>
          <h2>Post 64 Changing Veterans Lives</h2>
          <h3>Who We Are</h3>
          <p>
            American Legion Post 64 is a proud chapter of The American Legion, a patriotic veterans
            organization founded in 1919 by those returning from World War I. Based in Ahwatukee,
            Post 64 continues that legacy through service, advocacy, and unwavering support for
            veterans, servicemembers, and their families.
          </p>
          <p>
            We are a <strong>community-driven post</strong>—built not around a building, but around
            people. Our strength comes from the relationships we build, the support we provide, and
            the impact we make across our local community.
          </p>
        </div>
        <AboutTheLegion />
      </section>
    </div>
  )
}

const figures = [
  ['Membership', '130', 'membership.webp'],
  ['Community Veteran Organizations', '1', 'community.webp'],
  ['Year Founded', '1993', 'founded.webp'],
  ['Ahwatukee Population', '83,464', 'population.webp'],
] as const

function PostFigures() {
  return (
    <section className={styles.figures}>
      <Image src={assetPath('/Images/post-64/salute.webp')} fill alt="" />
      <h2>Ahwatukee Post 64</h2>
      <dl>
        {figures.map(([title, value, file]) => (
          <div key={title}>
            <dt>
              <Image src={assetPath('/Images/post-64/' + file)} width={48} height={48} alt="" />
              {title}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function LearnMore() {
  return (
    <InformationDialog id="Learn_More" trigger="learn-more-link">
      <div className={styles.more}>
        <div>
          <h2 id="Learn_More-title">Our Mission:</h2>
          <p>
            <strong>{postInfo.mission}</strong>
          </p>
          <p>
            We are committed to ensuring that every veteran has access to the support, resources,
            and camaraderie they earned through service.
          </p>
          <Image
            src={assetPath('/Images/post-64/mission.webp')}
            width={1440}
            height={1080}
            alt="Veterans gathered around a table"
          />
          <h2>Why It Matters:</h2>
          <p>
            Post 64 is more than an organization—it’s a support system, an advocate, and a
            community.
          </p>
          <p>
            We understand the sacrifices made in service to this country. We honor those sacrifices
            by ensuring no veteran is left behind, no family is unsupported, and no service goes
            unrecognized.
          </p>
          <Image
            src={assetPath('/Images/post-64/why-it-matters.webp')}
            width={1440}
            height={1080}
            alt="A Post 64 meeting"
          />
          <h2>Get Involved:</h2>
          <p>
            Whether you’re a veteran, family member, or community supporter, there is a place for
            you here.
          </p>
          <p>
            <strong>Join us. Connect with us. Stand with us.</strong>
          </p>
        </div>
        <div>
          <h2>What We Do:</h2>
          <p>
            <strong>
              Post 64 is focused on real-world impact and direct support. Our core efforts include:
            </strong>
          </p>
          <ul>
            <li>
              <strong>Veteran Advocacy & VA Claims Assistance</strong> Helping veterans navigate the
              VA system, develop claims, and secure the benefits they earned.
            </li>
            <li>
              <strong>Family & Survivor Support</strong> Standing beside families during times of
              need, ensuring they are not left to navigate challenges alone.
            </li>
            <li>
              <strong>Military Honors & Final Respect</strong> Providing funeral honors and
              committal services to ensure every veteran is honored with dignity.
            </li>
            <li>
              <strong>Community Outreach & Service</strong> Hosting events, building partnerships,
              and giving back to the Ahwatukee community.
            </li>
            <li>
              <strong>Youth Programs & Development</strong> Supporting initiatives that build
              leadership, discipline, and patriotism in the next generation.
            </li>
          </ul>
          <Image
            src={assetPath('/Images/post-64/what-we-do.webp')}
            width={980}
            height={1307}
            alt="The Post 64 tent at a community event"
          />
        </div>
      </div>
    </InformationDialog>
  )
}

// The popup's Divi blurb icons, drawn from the same Font Awesome masks as the other pages.
function DetailIcon({ name }: { name: string }) {
  return (
    <span
      className={styles.detailIcon}
      aria-hidden="true"
      style={{ maskImage: 'url(' + assetPath('/post-64/icons/' + name + '.svg') + ')' }}
    />
  )
}

function ContactUs() {
  // The Post's Zeffy contact link when one is named, as on the Contact Us page.
  const zeffy = loadZeffyCampaigns().contact
  return (
    <InformationDialog id="contact_id" alias="cotact_id" trigger="contact-link">
      {/* WordPress's contact_id popup: the contact form beside the Post's details. */}
      <div className={styles.contactPanel}>
        <div className={styles.contactForm}>
          <span className={styles.contactRule} aria-hidden="true" />
          <h2 id="contact_id-title">Contact Us</h2>
          {zeffy ? (
            <div dangerouslySetInnerHTML={{ __html: zeffyEmbed('contact', zeffy) }} />
          ) : (
            <div className="post-wordpress-form" data-wordpress-form="987530557" />
          )}
        </div>
        <div className={styles.contactDetails}>
          <SocialLinks
            order={['Facebook', 'X', 'LinkedIn', 'Instagram']}
            className={styles.contactSocial}
          />
          <ul>
            <li>
              <DetailIcon name="map-marker-alt" />
              5001 E Cheyenne Dr, Phoenix, AZ 85044
            </li>
            <li>
              <DetailIcon name="phone-alt" />
              Commander: <a href="tel:+17157124966">(715) 712-4966</a>
            </li>
            <li>
              <DetailIcon name="phone-alt" />
              Veteran Service Officer: <a href="tel:+14802340755">(480) 234-0755</a>
            </li>
            <li>
              <DetailIcon name="envelope" />
              <a href="mailto:admin@americanlegionpost64.org">
                Admin@
                <wbr />
                AmericanLegionPost64.org
              </a>
            </li>
          </ul>
        </div>
      </div>
      <WordPressForms pageId={wordpressPageId} />
    </InformationDialog>
  )
}

export default function WhoWeArePage() {
  return (
    <main className={postFonts + ' ' + styles.page}>
      <Introduction />
      <OurWork />
      <Generations />
      <Community />
      <PostFigures />
      <FooterCopy id="who-we-are--footer-copy" />
      <LearnMore />
      {/* Where the live page ends its content, before the theme footer. */}
      <span className="et_bloom_bottom_trigger" />
      <ContactUs />
      <Newsletter path="/who-we-are/" />
    </main>
  )
}
