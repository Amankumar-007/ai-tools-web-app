import { ALL_CATEGORIES, type CategoryInfo } from './categories'
import { CATEGORY_TOOL_SLUGS } from './categoryTools'

/**
 * Indexing rules for the /ai-tools/category/<slug> hubs, shared by the category
 * page (robots meta), the sitemap and the tool pages' "Also listed in" links,
 * so the three never disagree.
 *
 * A category with fewer tools than this is a thin page: it stays reachable
 * (`noindex, follow`, so its links still count) but is kept out of the sitemap
 * and out of internal "browse the category" links.
 */
export const INDEXABLE_CATEGORY_MIN_TOOLS = 5

/** Categories that are editorial picks rather than a topic someone searches for. */
const EDITORIAL_CATEGORIES = new Set(['latest-ai', 'future-tools', 'aixploria-selection', 'amazing', 'supertools', 'ai-useful'])

/**
 * Topic categories that list a tool by hand (CATEGORY_TOOL_SLUGS), most
 * specific first (fewest tools), limited to indexable ones.
 */
export function topicCategoriesForTool(toolSlug: string, limit = 4): CategoryInfo[] {
  return ALL_CATEGORIES
    .filter((category) => !EDITORIAL_CATEGORIES.has(category.slug))
    .map((category) => ({ category, picks: CATEGORY_TOOL_SLUGS[category.slug] || [] }))
    .filter(({ picks }) => picks.length >= INDEXABLE_CATEGORY_MIN_TOOLS && picks.includes(toolSlug))
    .sort((a, b) => a.picks.length - b.picks.length)
    .slice(0, limit)
    .map(({ category }) => category)
}

/** "Image Generators" -> "Image Generators AI tools", "Developer Tools" -> "Developer Tools", "AI Agents" -> "AI Agents tools". */
export function categoryLabel(name: string): string {
  if (/\btools?$/i.test(name)) return name
  return /\bAI\b/i.test(name) ? `${name} tools` : `${name} AI tools`
}

/** A search-friendly title for a category hub, e.g. "Best Image Generators AI Tools: 16 Compared". */
export function categoryTitle(name: string, count: number): string {
  const label = categoryLabel(name).replace(/ tools$/, ' Tools')
  const full = `Best ${label}: ${count} Compared`
  // Leave room for the " | TomatoAi" suffix (60 characters in all).
  return full.length <= 49 ? full : `Best ${label}`
}
