import { Suspense } from 'react'
import type { Metadata } from 'next'
import ExploreHome from '@/components/community/ExploreHome'
import { createPageMetadata } from '@/metadata-utils'

export const metadata: Metadata = createPageMetadata({
  title: 'Explore: posts and photos from AI builders | TomatoAI',
  description: 'Explore the TomatoAI community. Share what you build with AI, post photos, and like and comment on posts from other builders.',
  path: '/explore',
})

export default function ExplorePage() {
  // Suspense: the page reads ?tag= in the browser.
  // The heading is rendered on the server: the feed below only fills in after the page loads,
  // so a heading inside it is missing from the HTML crawlers read.
  return (
    <>
      <h1 className="sr-only">Explore the TomatoAI community: posts and photos from AI builders</h1>
      <Suspense><ExploreHome /></Suspense>
    </>
  )
}
