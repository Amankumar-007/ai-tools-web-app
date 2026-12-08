import { DAILY_TOOLS, toolsByCategory } from '@/lib/daily-tools/registry'
import { llmsIndex } from '@/lib/daily-tools/seo'
import { ALL_CATEGORIES } from '@/lib/categories'
import { getToolsForCategory } from '@/lib/categoryTools'
import { getFallbackTools } from '@/services/aiToolsDb'
import { getAllTools } from '@/lib/tools'
import { categoryLabel } from '@/lib/category-seo'
import { SITE_URL } from '@/metadata-utils'

// A short, plain-text map of the site for AI assistants (see llmstxt.org). Built from the same registry and
// directory data as the pages, so it never lists a page that does not exist.
export const dynamic = 'force-static'

/** Review pages most people look for first; only listed if the page exists. */
const POPULAR_REVIEWS = ['chatgpt', 'claude', 'gemini', 'perplexity', 'deepseek', 'grok', 'midjourney', 'cursor', 'github-copilot', 'notion-ai', 'gamma', 'elevenlabs', 'suno-ai', 'runway', 'n8n', 'canva-ai']

function directorySection(): string[] {
  const tools = getAllTools()
  const directoryTools = getFallbackTools()
  const bySlug = new Map(tools.map((t) => [t.slug, t]))
  const lines = [
    `## AI Tools Directory (${tools.length} AI tools)`,
    '',
    `Each AI tool has a review page at ${SITE_URL}/ai-tools/<name> with what it does, pricing (free, freemium or paid), key features, pros and cons, FAQs and alternatives. No ratings are invented: the directory does not publish star ratings.`,
    '',
    `- [All AI tools](${SITE_URL}/ai-tools): search and filter by category and pricing`,
  ]
  const categories = ALL_CATEGORIES.map((category) => ({ category, count: getToolsForCategory(category.slug, directoryTools).tools.length }))
    .filter(({ count }) => count >= 10)
    .sort((a, b) => b.count - a.count)
  for (const { category, count } of categories) {
    lines.push(`- [Best ${categoryLabel(category.name)}](${SITE_URL}/ai-tools/category/${category.slug}): ${count} tools. ${category.description}`)
  }
  lines.push('', '### Popular AI tool reviews', '')
  for (const slug of POPULAR_REVIEWS) {
    const tool = bySlug.get(slug)
    if (tool) lines.push(`- [${tool.name}](${SITE_URL}/ai-tools/${tool.slug}): ${tool.description} Pricing: ${tool.pricing}.`)
  }
  lines.push('')
  return lines
}

export function GET() {
  return new Response(llmsIndex(DAILY_TOOLS, toolsByCategory(), directorySection()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800', 'X-Content-Type-Options': 'nosniff' },
  })
}
