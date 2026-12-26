'use client'

import { useEffect } from 'react'
import { legacyPostPath } from '@/lib/post-64-queries'

export function LegacyPostQuery({ archivePages }: { archivePages: string[] }) {
  useEffect(() => {
    const { search, hash } = window.location
    const path = legacyPostPath(search, hash, archivePages)
    if (path) window.location.replace(path)
  }, [archivePages])
  return null
}
