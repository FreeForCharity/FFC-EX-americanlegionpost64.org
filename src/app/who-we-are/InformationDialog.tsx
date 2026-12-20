'use client'

import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import styles from './WhoWeAre.module.css'

type Props = {
  id: string
  alias?: string
  trigger: string
  children: React.ReactNode
}

// The public page links to #cotact_id, but its contact panel is named #contact_id.
// Honor both spellings, including direct visits and browser history navigation.
function matchesHash(id: string, alias?: string) {
  return location.hash === '#' + id || (!!alias && location.hash === '#' + alias)
}

export default function InformationDialog({ id, alias, trigger, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    function sync() {
      if (!dialog) return
      if (matchesHash(id, alias)) {
        if (!dialog.open) dialog.showModal()
      } else if (dialog.open) dialog.close()
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [id, alias])

  return (
    <>
      {alias && <span id={alias} className={styles.alias} />}
      <dialog
        className={styles.dialog}
        aria-labelledby={id + '-title'}
        id={id}
        ref={ref}
        onClose={() => {
          if (!matchesHash(id, alias)) return
          history.replaceState(history.state, '', location.pathname + location.search)
          document.getElementById(trigger)?.focus()
        }}
      >
        <button type="button" aria-label="Close" onClick={() => ref.current?.close()}>
          <X aria-hidden="true" />
        </button>
        <a href={'#' + trigger} className={styles.noScriptClose}>
          Close
        </a>
        {children}
      </dialog>
    </>
  )
}
