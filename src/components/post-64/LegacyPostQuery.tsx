'use client'

import { useEffect } from 'react'
import { legacyPostPath } from '@/lib/post-64-queries'

export function LegacyPostQuery() {
  useEffect(() => {
    const { search, hash } = window.location
    const path = legacyPostPath(search, hash)
    if (path) window.location.replace(path)
  }, [])
  return null
}
