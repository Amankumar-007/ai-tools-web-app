import fs from 'fs'
import path from 'path'
import { getToolContent as getToolContentEntry, type ToolContentEntry } from '@/data/tool-content'
import { localLogoPath } from '@/lib/logoHelper'

export interface DirectoryTool {
  id: number
  slug: string
  name: string
  category: string
  website: string
  pricing: string
  description: string
  features: string[]
  source?: string
  sourceDate?: string
  /** Optional hand-written search title and description (see createToolMetadata). */
  seoTitle?: string
  seoDescription?: string
}

let cache: DirectoryTool[] | null = null

// Reads the same dataset the /ai-tools listing page fetches client-side
// (public/data/ai-tools.json), so tool detail pages and the sitemap stay
// in sync with what's actually shown in the directory.
export function getAllTools(): DirectoryTool[] {
  if (cache) return cache
  const filePath = path.join(process.cwd(), 'public', 'data', 'ai-tools.json')
  const raw = fs.readFileSync(filePath, 'utf8')
  cache = JSON.parse(raw) as DirectoryTool[]
  return cache
}

export function getToolBySlug(slug: string): DirectoryTool | undefined {
  return getAllTools().find((tool) => tool.slug === slug)
}

export function getToolContent(slug: string): ToolContentEntry | undefined {
  return getToolContentEntry(slug)
}

/** The tool's saved logo (public/logos, see scripts/fetch-logos.mjs), or Google's favicon when none was saved. */
export function getToolLogoUrl(website: string, slug?: string): string {
  const local = localLogoPath(slug)
  if (local) return local
  try {
    return `https://www.google.com/s2/favicons?domain=${new URL(website).hostname}&sz=128`
  } catch {
    return `https://www.google.com/s2/favicons?domain=example.com&sz=128`
  }
}
