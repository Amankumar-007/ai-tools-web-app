import type { ReactNode } from 'react'

import ToolWorkspace from '@/components/daily-tools/workspace/ToolWorkspace'

// Stays mounted while moving between tool pages, so open tools (tabs) keep their state.
export default function ToolsLayout({ children }: { children: ReactNode }) {
  return <ToolWorkspace>{children}</ToolWorkspace>
}
