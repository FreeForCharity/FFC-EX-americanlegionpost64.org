import { postInfo } from './post-info'

// This opens the visitor's mail application. Post 64 handles the request.
const subject = 'Newsletter Sign-Up — Post 64'
const body = [
  'Hello Post 64,',
  '',
  'Please add me to the monthly newsletter mailing list.',
  '',
  'Name:',
  'Email:',
  '',
  'Thank you.',
].join('\r\n')

export const subscribeMailto =
  'mailto:' +
  postInfo.email +
  '?subject=' +
  encodeURIComponent(subject) +
  '&body=' +
  encodeURIComponent(body)
