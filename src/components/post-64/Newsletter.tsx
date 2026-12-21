import { assetPath } from '@/lib/assetPath'
import { showsNewsletter } from '@/lib/post-64-newsletter-popup'
import { loadNewsletterSignup } from '@/lib/post-64-newsletter-signup'
import { NewsletterPopup } from './NewsletterPopup'

// The live site's newsletter pop-up, with the live plugin's own stylesheet, on
// every Post page except Donate and Peter H. Meier. It appears once the Post's
// Mailchimp sign-up form is in src/data/post-64/newsletter-signup.json.
export function Newsletter({ path }: { path: string }) {
  const signup = loadNewsletterSignup()
  if (!signup || !showsNewsletter(path)) return null
  return (
    <>
      <link rel="stylesheet" href={assetPath('/post-64/newsletter/bloom.min.css')} />
      <NewsletterPopup key={path} action={signup.action} />
    </>
  )
}
