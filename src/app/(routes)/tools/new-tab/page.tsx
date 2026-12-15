import type { Metadata } from 'next'

import NewTabPage from '@/components/daily-tools/workspace/NewTabPage'

export const metadata: Metadata = {
  title: { absolute: 'New tab | TomatoAi Daily Tools' },
  robots: { index: false, follow: true },
}

export default function NewTab() {
  return <NewTabPage />
}
