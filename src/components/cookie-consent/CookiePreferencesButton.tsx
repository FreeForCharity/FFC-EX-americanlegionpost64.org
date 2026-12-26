'use client'

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      data-cookie-preferences
      aria-haspopup="dialog"
      className="cursor-pointer underline focus-visible:outline-2 focus-visible:outline-offset-4"
      onClick={(event) => window.openCookiePreferences?.(event.currentTarget)}
    >
      Cookie preferences
    </button>
  )
}
