import { getAllTools } from '@/lib/tools';
import AIToolsDirectoryClient, { type Tool } from './AIToolsDirectoryClient';

// Server-rendered so the directory (the site's core content) is present in
// the initial HTML for crawlers/answer engines, instead of an empty shell
// that only fills in after a client-side fetch of ai-tools.json.
// Featured on the directory: the most-used assistant plus tools people search for by name.
const FEATURED = new Set(['chatgpt', 'claude', 'runway-ml'])

// Searches people make that land on a tool page (from the keyword gap report): linked with
// descriptive text so both the reader and search engines know where each link goes.
const POPULAR_SEARCHES = [
  { label: 'Runway ML review & pricing', href: '/ai-tools/runway-ml' },
  { label: 'Tome AI presentation alternatives', href: '/ai-tools/tome' },
  { label: 'Gamma AI presentations', href: '/ai-tools/gamma' },
  { label: 'Kling AI video generator', href: '/ai-tools/kling-ai' },
  { label: 'Luma Dream Machine', href: '/ai-tools/luma-dream-machine' },
  { label: 'Midjourney image generator', href: '/ai-tools/midjourney' },
  { label: 'Perplexity AI search', href: '/ai-tools/perplexity' },
  { label: 'Canva AI design', href: '/ai-tools/canva-ai' },
]

export default function AIToolsDirectory() {
  const all = getAllTools()
  const known = new Set(all.map((t) => t.slug))
  // Only the fields the directory shows: every extra field is repeated 450 times in the page.
  const tools: Tool[] = all.map((item, index) => ({
    id: index,
    slug: item.slug,
    name: item.name,
    category: item.category,
    description: item.description,
    website: item.website,
    pricing: item.pricing as Tool['pricing'],
    ...(item.sourceDate ? { sourceDate: item.sourceDate } : {}),
    ...(item.source ? { isVerified: true } : {}),
    ...(FEATURED.has(item.slug) ? { isFeatured: true } : {}),
  }));

  const popular = POPULAR_SEARCHES.filter((p) => known.has(p.href.split('/').pop()!))
  return <AIToolsDirectoryClient initialTools={tools} popular={popular} />;
}
