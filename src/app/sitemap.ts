import { MetadataRoute } from 'next'
import { getAllTools } from '@/lib/tools'
import { agentWorkflows } from '@/app/data/agent-workflows'
import { DAILY_TOOLS } from '@/lib/daily-tools/registry'
import { hubImageUrl, TOOLS_UPDATED, toolImageUrl } from '@/lib/daily-tools/seo'
import { SITE_URL } from '@/metadata-utils'
import { ALL_CATEGORIES } from '@/lib/categories'
import { getFallbackTools } from '@/services/aiToolsDb'
import { getToolsForCategory } from '@/lib/categoryTools'
import { INDEXABLE_CATEGORY_MIN_TOOLS } from '@/lib/category-seo'

const baseUrl = SITE_URL

// Fixed build-time date for evergreen static pages - only bumped when the
// underlying page content meaningfully changes, unlike the old `new Date()`
// (which falsely claimed every page changed on every request).
const SITE_BUILD_DATE = '2026-07-13'

// Pages whose content really changed after SITE_BUILD_DATE. Bump an entry only
// when that page's visible content changes.
const ROUTE_UPDATED: Record<string, string> = {
  '': '2026-12-08', // Daily Tools section, crawlable links into the directory
  '/ai-tools': '2026-12-08', // directory now server-rendered with every category
}

const STATIC_ROUTES: Array<{ path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }> = [
  { path: '', priority: 1, changeFrequency: 'daily' },
  { path: '/ai-tools', priority: 0.9, changeFrequency: 'daily' },
  { path: '/tools', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/trending', priority: 0.9, changeFrequency: 'hourly' },
  { path: '/about', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/pricing', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/explore', priority: 0.6, changeFrequency: 'daily' },
  { path: '/prompts', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/prompt-generator', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/content-generator', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/summarization', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/resume-analyzer', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/search-thumbnail', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/roadmap', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/outlier', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/optimize-with-ai', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/ai-videos', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/ai-workflows', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/n8n-templates', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/tomato-ai', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/docs', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/trending/repos', priority: 0.7, changeFrequency: 'hourly' },
  { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = STATIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: route.path === '/trending' ? new Date().toISOString() : route.path === '/tools' ? TOOLS_UPDATED : ROUTE_UPDATED[route.path] ?? SITE_BUILD_DATE,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
    ...(route.path === '/tools' ? { images: [hubImageUrl] } : {}),
  }))

  const toolPages = getAllTools().map((tool) => ({
    url: `${baseUrl}/ai-tools/${tool.slug}`,
    // The date the tool's facts were last checked against its official source,
    // when that is newer than the site-wide date.
    lastModified: tool.sourceDate && tool.sourceDate > SITE_BUILD_DATE ? tool.sourceDate : SITE_BUILD_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  const workflowPages = agentWorkflows.map((workflow) => ({
    url: `${baseUrl}/ai-workflows/${workflow.slug}`,
    lastModified: SITE_BUILD_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  const dailyToolPages = DAILY_TOOLS.map((tool) => ({
    url: `${baseUrl}/tools/${tool.slug}`,
    lastModified: TOOLS_UPDATED,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
    images: [toolImageUrl(tool.slug)],
  }))

  // Category hubs link to every tool in them. Only categories with enough tools
  // to be useful are listed (thinner ones are `noindex, follow`, see category-seo).
  const directoryTools = getFallbackTools()
  const categoryPages = ALL_CATEGORIES.filter(
    (category) => getToolsForCategory(category.slug, directoryTools).tools.length >= INDEXABLE_CATEGORY_MIN_TOOLS
  ).map((category) => ({
    url: `${baseUrl}/ai-tools/category/${category.slug}`,
    lastModified: '2026-12-08',
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [...staticPages, ...dailyToolPages, ...categoryPages, ...toolPages, ...workflowPages]
}
