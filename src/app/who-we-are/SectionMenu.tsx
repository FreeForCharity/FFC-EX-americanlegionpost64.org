'use client'

import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { PostLink } from '@/components/post-64/PostLink'
import styles from './WhoWeAre.module.css'

const links = [
  ['/who-we-are/contact-us/', 'Contact Us'],
  ['/who-we-are/our-leadership/', 'Our Leadership'],
  ['/who-we-are/our-mission/', 'Our Mission'],
  ['/who-we-are/our-organization/', 'Our Organization'],
  ['/who-we-are/our-partnerships/', 'Our Partnerships'],
]

// WordPress's "Who We Are:" menu module. Below 981 px Divi collapses it behind a
// menu button; on the live page that button does nothing (the page's script errors
// stop Divi from building the menu), so here it opens the same five links.
export function SectionMenu() {
  const [open, setOpen] = useState(false)
  return (
    <nav className={styles.sectionLinks} aria-labelledby="who-we-are" data-open={open}>
      <h2 id="who-we-are">Who We Are:</h2>
      <button
        type="button"
        className={styles.sectionToggle}
        aria-expanded={open}
        aria-controls="who-we-are-links"
        aria-label={open ? 'Close the Who We Are menu' : 'Open the Who We Are menu'}
        onClick={() => setOpen(!open)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <ul id="who-we-are-links">
        {links.map(([href, label]) => (
          <li key={href}>
            <PostLink href={href}>{label}</PostLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
