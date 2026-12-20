import type { NewsPost } from './types'

const post: NewsPost = {
  slug: 'american-flag-retirement-boxes',
  title: 'American Flag Retirement Boxes',
  date: '2026-01-19',
  excerpt: 'Post 64 announced a new flag retirement box at ACE Hardware in Ahwatukee Foothills.',
  coverImage: '/Images/post-64/american-flag-retirement-boxes.webp',
  coverAlt: 'A flag retirement drop box marked “Flag Drop” with a U.S. flag on the front.',
  sourceUrl: 'https://americanlegionpost64.org/american-flag-retirement-boxes/',
  body: [
    {
      type: 'paragraph',
      text: 'The new location is at 1335 E Chandler Blvd, Phoenix, AZ 85048. The original box remains at the Ahwatukee Recreation Center, 5001 E Cheyenne Dr, Phoenix, AZ 85044.',
    },
    {
      type: 'paragraph',
      text: 'The Post collects worn flags at both locations for a formal retirement ceremony. The original article includes directions to each box.',
    },
  ],
}

export default post
