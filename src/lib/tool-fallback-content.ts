import type { ToolContentEntry } from '@/data/tool-content'
import type { DirectoryTool } from '@/lib/tools'

/**
 * Content for AI tool pages that have no hand-written review yet.
 *
 * Built only from facts in the directory (description, category, pricing, features, website) and
 * from the related tools on the same page: nothing is invented. It answers the questions people
 * search for (what is it, is it free, what can it do, alternatives) so those pages are not thin.
 */

const AUDIENCE: Array<[RegExp, string]> = [
  [/video|animation|avatar/i, 'video creators, marketers and social media teams who need clips without a full editing workflow'],
  [/image|design|art|photo|logo|graphic/i, 'designers, marketers and creators who need visuals quickly'],
  [/writ|copy|content|blog|paraphras|grammar|essay/i, 'writers, students, marketers and bloggers who produce a lot of text'],
  [/code|developer|programming|devops|api/i, 'developers and engineering teams'],
  [/seo|marketing|ads|social|brand/i, 'marketers, founders and agencies running campaigns'],
  [/sales|crm|lead|email/i, 'sales teams, founders and customer-facing staff'],
  [/research|search|knowledge|education|learn|study/i, 'students, researchers and knowledge workers'],
  [/voice|audio|music|speech|transcri|podcast/i, 'podcasters, musicians, video creators and anyone working with audio'],
  [/legal|law/i, 'lawyers and legal teams'],
  [/data|analytic|business intelligence|spreadsheet/i, 'analysts and teams who work with data'],
  [/productivity|assistant|automation|workflow|agent/i, 'professionals and teams who want to automate repetitive work'],
  [/presentation|slide/i, 'founders, students and teams who make decks often'],
]

function audienceFor(tool: DirectoryTool): string {
  const hay = `${tool.category} ${tool.features.join(' ')}`
  return AUDIENCE.find(([re]) => re.test(hay))?.[1] ?? 'people and teams who want to do this kind of work faster with AI'
}

const list = (items: string[]) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

function host(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return url }
}

function pricingText(tool: DirectoryTool, site: string): string {
  switch (tool.pricing) {
    case 'Free':
      return `${tool.name} is listed as free to use. Free tools sometimes add limits or paid extras later, so check ${site} for the current terms before you rely on it for regular work.`
    case 'Freemium':
      return `${tool.name} has a free plan or free tier, so you can try it without paying. Heavier use and advanced features sit on paid plans; the limits change often, so check the pricing page on ${site} for the current free allowance and plan prices.`
    case 'Paid':
      return `${tool.name} is a paid tool with no permanent free plan. Many paid AI tools offer a trial or a demo, so check ${site} for a trial before you subscribe, and compare it with a free alternative from the list below.`
    default:
      return `Pricing for ${tool.name} is listed as ${tool.pricing || 'not published'}. Check ${site} for the current plans before signing up.`
  }
}

export function fallbackToolContent(tool: DirectoryTool, related: DirectoryTool[]): ToolContentEntry {
  const site = host(tool.website)
  const features = tool.features.slice(0, 6).map((f) => f.trim()).filter(Boolean)
  const lower = features.map((f) => f.toLowerCase())
  const alts = related.slice(0, 4).map((t) => t.name)
  const audience = audienceFor(tool)
  const free = tool.pricing === 'Free' || tool.pricing === 'Freemium'

  return {
    overview: `${tool.name} is an AI ${tool.category.toLowerCase()} tool. ${tool.description}${features.length ? ` Its main features are ${list(lower)}.` : ''} It is aimed at ${audience}.`,
    howItWorks: `To try ${tool.name}, open ${site} and create an account${free ? ' on the free plan' : ''}.${features[0] ? ` Start with ${lower[0]}${features[1] ? `, then try ${lower[1]}` : ''} on a small, real task of your own.` : ''} Compare the result with ${alts[0] ? `an alternative such as ${alts[0]}` : 'another tool in the same category'} before you commit to a paid plan or move your team's work onto it.`,
    freeTierInfo: pricingText(tool, site),
    useCases: features.map((f) => `${f} with ${tool.name}`),
    pros: [],
    cons: [],
    faqs: [
      { question: `What is ${tool.name}?`, answer: `${tool.description} It is listed in the ${tool.category} category of the TomatoAi AI tools directory.` },
      { question: `Is ${tool.name} free?`, answer: pricingText(tool, site) },
      ...(features.length ? [{ question: `What can ${tool.name} do?`, answer: `Its main features are ${list(lower)}.` }] : []),
      { question: `Who is ${tool.name} for?`, answer: `It is best suited to ${audience}.` },
      ...(alts.length ? [{ question: `What are the best ${tool.name} alternatives?`, answer: `Similar tools include ${list(alts)}. Compare them on pricing, output quality and the features you need most.` }] : []),
    ],
  }
}
