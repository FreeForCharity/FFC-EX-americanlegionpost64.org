'use client'

import Image from 'next/image'
import { CookiePreferencesButton } from '@/components/cookie-consent/CookiePreferencesButton'
import { ChevronDown, Menu, Search, X } from 'lucide-react'
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaXTwitter } from 'react-icons/fa6'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import menu from '@/data/post-64-menu.json'
import { assetPath } from '@/lib/assetPath'
import { searchSite, type SearchEntry } from '@/lib/post-64-search'
import { MANAGE_THIS_SITE_TEXT, manageThisSiteHref } from '@/lib/manage-this-site'
import { PostLink } from './PostLink'
import { postFonts } from './PostFonts'
import styles from './PostNavigation.module.css'

interface Entry {
  label: string
  href: string
  children?: Entry[]
}

function Submenu({ items }: { items: Entry[] }) {
  const path = usePathname()
  return (
    <ul>
      {items.map(({ href, label, children }) => (
        <li key={href}>
          <PostLink
            href={href}
            aria-current={path === href || path === href.slice(0, -1) ? 'page' : undefined}
          >
            {label}
          </PostLink>
          {children && <Submenu items={children} />}
        </li>
      ))}
    </ul>
  )
}

function flatten(items: Entry[]): Entry[] {
  return items.flatMap((item) => [item, ...flatten(item.children ?? [])])
}

const destinations = [...new Map(flatten(menu).map((item) => [item.href, item])).values()]

// The site search index is built after `next build` (scripts/post-64-search-index.cjs)
// and fetched the first time a visitor opens the search.
let searchIndex: Promise<SearchEntry[] | null> | undefined
function loadSearchIndex() {
  searchIndex ??= fetch(assetPath('/post-64/search-index.json'))
    .then((response) => (response.ok ? (response.json() as Promise<SearchEntry[]>) : null))
    .catch(() => null)
    .then((entries) => {
      // Try again the next time the search opens.
      if (!entries) searchIndex = undefined
      return entries
    })
  return searchIndex
}

function SearchResults({
  query,
  index,
}: {
  query: string
  index: SearchEntry[] | null | undefined
}) {
  if (index === undefined) return <p role="status">Searching…</p>
  if (index === null) {
    // Without the index (a development server, or a failed request), fall back
    // to the menu so the dialog still leads somewhere.
    const results = destinations.filter(({ label }) =>
      label.toLowerCase().includes(query.trim().toLowerCase())
    )
    return (
      <>
        <p role="status">
          {results.length
            ? 'Site search is unavailable. Matching menu pages:'
            : 'No matching menu items.'}
        </p>
        {results.length > 0 && (
          <Submenu items={results.map(({ href, label }) => ({ href, label }))} />
        )}
      </>
    )
  }
  const hits = searchSite(index, query)
  return (
    <>
      <p role="status">
        {hits.length === 0
          ? 'No results found.'
          : hits.length === 1
            ? '1 result'
            : hits.length + ' results'}
      </p>
      {hits.length > 0 && (
        <ol className={styles.results}>
          {hits.map((hit) => (
            <li key={hit.path}>
              <PostLink href={hit.path}>{hit.title}</PostLink>
              <p>{hit.excerpt}</p>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

export function PostHeader() {
  const path = usePathname()
  const [mobile, setMobile] = useState(false)
  const [active, setActive] = useState('')
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState<SearchEntry[] | null>()
  const search = useRef<HTMLDialogElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const navigation = useRef<HTMLElement>(null)

  function openSearch() {
    close()
    setQuery('')
    search.current?.showModal()
    loadSearchIndex().then(setIndex)
  }

  // WordPress serves its search results at /?s=…; GitHub Pages serves the home
  // page there, which opens the search with the same words.
  useEffect(() => {
    const words = new URLSearchParams(window.location.search).get('s')
    if (words === null) return
    search.current?.showModal()
    loadSearchIndex().then((entries) => {
      setQuery(words)
      setIndex(entries)
    })
  }, [])

  function close() {
    setActive('')
    setMobile(false)
  }

  function handleHover(href: string) {
    // Leaving the menu or crossing another item must not hide a focused link.
    if (!mobile && !navigation.current?.contains(document.activeElement)) setActive(href)
  }

  return (
    <header
      className={styles.header}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        if (search.current?.open) {
          // A populated search input otherwise consumes Escape to clear the field.
          event.preventDefault()
          search.current.close()
        } else if (active) {
          event.currentTarget
            .querySelector<HTMLButtonElement>('nav button[aria-expanded="true"]')
            ?.focus()
          setActive('')
        } else if (mobile) {
          menuButton.current?.focus()
          close()
        }
      }}
    >
      <div className={styles.bar}>
        <PostLink href="/" aria-label="American Legion Post 64 — Home" className={styles.brand}>
          <Image
            width={37}
            height={43}
            src={assetPath('/Images/post-64/be-the-one.png')}
            alt="Be the One"
            loading="eager"
          />
        </PostLink>
        <button
          className={styles.mobile}
          ref={menuButton}
          type="button"
          aria-controls="post-menu"
          aria-expanded={mobile}
          aria-label={mobile ? 'Close menu' : 'Open menu'}
          onClick={() => {
            setMobile(!mobile)
            setActive('')
          }}
        >
          {mobile ? <X /> : <Menu />}
        </button>
        <nav
          ref={navigation}
          id="post-menu"
          aria-label="Primary navigation"
          className={styles.menu}
          data-open={mobile}
          onMouseLeave={() => handleHover('')}
        >
          <ul>
            {menu.map(({ href, label, children }, index) => (
              <li
                key={href}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setActive('')
                }}
              >
                <PostLink
                  href={href}
                  aria-current={path === href || path === href.slice(0, -1) ? 'page' : undefined}
                  onMouseEnter={() => handleHover(href)}
                  onClick={close}
                >
                  {label}
                </PostLink>
                <button
                  type="button"
                  aria-label={label + ' submenu'}
                  aria-expanded={active === href}
                  aria-controls={'section-' + index}
                  onClick={() => setActive(active === href ? '' : href)}
                >
                  <ChevronDown size={16} strokeWidth={3} />
                </button>
                <div
                  id={'section-' + index}
                  data-open={active === href}
                  className={styles.submenu}
                  onClick={(event) => {
                    if ((event.target as Element).closest('a')) close()
                  }}
                >
                  <Submenu items={children} />
                </div>
              </li>
            ))}
          </ul>
        </nav>
        <button
          type="button"
          className={styles.search}
          aria-label="Search"
          onClick={() => openSearch()}
        >
          <Search size={20} />
        </button>
      </div>
      <dialog
        ref={search}
        aria-label="Search Post 64"
        className={styles.dialog}
        onClick={(event) => {
          if ((event.target as Element).closest('a')) search.current?.close()
        }}
      >
        <div>
          <input
            type="search"
            placeholder="Search …"
            aria-label="Search the Post 64 site"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" aria-label="Close search" onClick={() => search.current?.close()}>
            <X />
          </button>
        </div>
        {query.trim() && <SearchResults query={query} index={index} />}
      </dialog>
    </header>
  )
}

const networks = [
  ['LinkedIn', 'https://www.linkedin.com/company/99175614/', FaLinkedinIn],
  ['Facebook', 'https://www.facebook.com/AhwatukeePost64/', FaFacebookF],
  ['Instagram', 'https://www.instagram.com/ahwatukeepost64/', FaInstagram],
  ['X', 'https://twitter.com/64_america1564', FaXTwitter],
] as const

// WordPress parity: the live footer and the Who We Are contact dialog send all four
// icons to the LinkedIn page. Only "Connect With Us Online" on Our Organization links
// each network. Correcting the footer is listed for Post approval, not changed here.
const wordpressFooterHref = 'https://www.linkedin.com/company/99175614/'

export function SocialLinks({
  accounts = false,
  order,
  className,
}: {
  accounts?: boolean
  order?: readonly (typeof networks)[number][0][]
  className?: string
}) {
  const shown = order ? order.map((name) => networks.find(([n]) => n === name)!) : networks
  return (
    <div className={className ? styles.social + ' ' + className : styles.social}>
      {shown.map(([name, url, Icon]) => (
        <a
          key={name}
          aria-label={`Follow on ${name}`}
          title={`Follow on ${name}`}
          href={accounts ? url : wordpressFooterHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon aria-hidden="true" />
        </a>
      ))}
    </div>
  )
}

export function PostFooter({ copyrightYear }: { copyrightYear: number }) {
  // The public site is maintained in FFC. Private review copies do not manage it.
  const manage = manageThisSiteHref('FreeForCharity/FFC-EX-americanlegionpost64.org')
  return (
    <footer className={postFonts + ' ' + styles.footer} id="contactus">
      <div>
        <section>
          <h2>American Legion</h2>
          <p>
            If you are a veteran in need of assistance, please contact Post 64 via email, or call
            our VSO.
          </p>
          <a href="mailto:contact@americanlegionpost64.org">contact@americanlegionpost64.org</a>
          <p>
            Ahwatukee Post 64 Contact Number:
            <br />
            <a href="tel:+14807577779">(480) 757-7779</a>
          </p>
          <SocialLinks />
        </section>
        <section>
          <h2>Ahwatukee Post 64</h2>
          <p>
            5001 E. Cheyenne Dr.
            <br />
            Phoenix, AZ 85044
          </p>
          <p>
            Monthly Member&apos;s Business meeting is held on the 3rd Wednesday of every month @
            4:30PM
          </p>
          <a className={styles.host} href="https://www.freeforcharity.org">
            Managed By FreeForCharity.org
          </a>
        </section>
        <nav aria-label="Footer">
          <PostLink href="/who-we-are/contact-us/" target="_blank" rel="noopener noreferrer">
            Contact Us
          </PostLink>
          <PostLink href="/who-we-are/our-leadership/">Member Directory</PostLink>
          <a href={assetPath('/sitemap.xml')}>Sitemap</a>
          <PostLink
            href="/home/privacy-policy/ada-compliance/"
            target="_blank"
            rel="noopener noreferrer"
          >
            ADA Compliance
          </PostLink>
          <PostLink href="/home/privacy-policy/">Privacy Policy</PostLink>
          {/* WordPress points this label at Privacy; a Terms label must open a Terms page. */}
          <PostLink href="/home/privacy-policy/terms-conditions/">Terms &amp; Conditions</PostLink>
          <a href="https://www.legion.org">
            <Image
              src={assetPath('/Images/post-64/be-the-one-black.png')}
              width={480}
              height={125}
              alt="Be the One — The American Legion"
            />
          </a>
        </nav>
        {/* The copyright line sits where the live footer has it; the FFC policy
            links (#34) follow on their own line below it. */}
        <small>
          <span className={styles.copyright}>
            © Copyright {copyrightYear} The American Legion, Ahwatukee Post 64.
          </span>
          <span>
            <PostLink href="/sitemap/">HTML sitemap</PostLink> ·{' '}
            <PostLink href="/privacy-policy/">Site privacy policy</PostLink> ·{' '}
            <PostLink href="/terms-of-service/">Terms of service</PostLink> ·{' '}
            <PostLink href="/cookie-policy/">Cookie policy</PostLink> · <CookiePreferencesButton />
            {manage && (
              <>
                {' '}
                · <a href={manage}>{MANAGE_THIS_SITE_TEXT}</a>
              </>
            )}
          </span>
        </small>
      </div>
    </footer>
  )
}
