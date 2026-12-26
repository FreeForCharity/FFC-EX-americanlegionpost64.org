import localFont from 'next/font/local'

const rubik = localFont({
  src: '../../fonts/rubik/rubik-latin-700-normal.woff2',
  weight: '700',
  display: 'swap',
  variable: '--post-heading',
})

const nanum = localFont({
  src: '../../fonts/nanum-myeongjo/nanum-myeongjo-latin-700-normal.woff2',
  weight: '700',
  display: 'swap',
  variable: '--post-serif',
  adjustFontFallback: 'Times New Roman',
})

export const postFonts = [rubik.variable, nanum.variable].join(' ')
