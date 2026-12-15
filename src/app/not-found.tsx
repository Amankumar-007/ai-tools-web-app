import type { Metadata } from 'next'

import NotFoundClient from './NotFoundClient'

export const metadata: Metadata = {
  title: { absolute: 'Page not found | TomatoAi' },
  description: 'The page you were looking for could not be found. Search 200+ free tools or explore the TomatoAi AI tools directory instead.',
  robots: { index: false, follow: true },
}

export default function NotFound() {
  return <NotFoundClient />
}
