/**
 * Small, client-safe pieces of the Daily Tools catalogue: the kinds, the categories and the slim shapes the browser gets.
 * The full registry (long intro, steps and FAQ text for every tool) is server-only data: importing it into a client
 * component would ship all of that text to every visitor, so client code imports from here instead.
 */

export type ToolKind = 'ai' | 'local' | 'online';
export type ToolCategory = 'On-device AI' | 'Media & Documents' | 'Design & Images' | 'Career & Resume' | 'Creator & Business' | 'Write & Reply' | 'YouTube & Video' | 'Social Media' | 'SEO & Marketing' | 'Money' | 'Health & Fitness' | 'Plan & Learn' | 'Web & Developer' | 'Converters' | 'Text Tools' | 'Fun & Wishes' | 'Everyday Utilities';

export const CATEGORY_ORDER: ToolCategory[] = ['On-device AI', 'Media & Documents', 'Design & Images', 'Career & Resume', 'Creator & Business', 'Write & Reply', 'YouTube & Video', 'Social Media', 'SEO & Marketing', 'Money', 'Health & Fitness', 'Plan & Learn', 'Web & Developer', 'Converters', 'Text Tools', 'Fun & Wishes', 'Everyday Utilities'];

export const CATEGORY_BLURB: Record<ToolCategory, string> = {
  'On-device AI': 'Remove backgrounds, transcribe voice notes, write subtitles, read text from images and more with open AI models that run in your browser: free, unlimited, nothing uploaded.',
  'Media & Documents': 'Convert PDFs, make favicons and QR codes, compress images and save videos, all private and in your browser.',
  'Design & Images': 'Resize, watermark and convert images, make memes, gradients, palettes and placeholder images, all in your browser.',
  'YouTube & Video': 'Scripts, hooks, tags, channel names, embed codes, timestamp links and an earnings estimate for creators.',
  'Social Media': 'Threads, hashtags, captions, link and character tools, post previews and engagement rates for every platform.',
  'SEO & Marketing': 'Meta tags, schema, robots.txt, SERP previews, keyword and headline checks, ad copy and A/B test maths.',
  Converters: 'CSV, JSON, YAML, XML, Markdown, binary, Morse, number bases and words to numbers, converted instantly.',
  'Text Tools': 'Clean up line breaks, repeat or scramble text, check readability, make placeholder text and read text aloud.',
  'Fun & Wishes': 'Birthday wishes, wedding speeches, thank-you notes, poems and stories, written for the person and the moment.',
  'Career & Resume': 'Design a resume, match it to a job post, polish your bullet points and write the cover letter.',
  'Creator & Business': 'Invoices, planners and LinkedIn tools for freelancers, creators and small businesses.',
  'Write & Reply': 'Emails, replies, letters, captions and translation, in your tone and your language.',
  Money: 'Income tax, take-home salary, FDs, loans, investments, GST and shared expenses, in rupees.',
  'Health & Fitness': 'Meal plans, workouts and body numbers that use Indian health guidelines.',
  'Plan & Learn': 'Trips and study schedules built around your dates, budget and goals.',
  'Web & Developer': 'Regex, JWT, cron, SQL formatting, minifiers, hashes and JSON, plus speed test and your IP: quick, private developer tools.',
  'Everyday Utilities': 'Dates, units, passwords, timers, typing tests and random pickers you reach for every week.',
};

/** What the hub page needs about one tool. Built on the server from the registry (see hub-data.ts). */
export interface HubTool {
  slug: string;
  name: string;
  tagline: string;
  category: ToolCategory;
  kind: ToolKind;
  /** Needs a free account even though it is not an AI tool. */
  signIn: boolean;
  /** An open AI model runs in the browser (counts as AI in the hub filter, but needs no account). */
  onDevice: boolean;
  icon: string;
  color: string;
  isNew: boolean;
  /** Position in the "Most useful" row, or null when not featured. */
  featuredRank: number | null;
  /** Lower-cased, accent-free text the search box matches against (name, tagline, category, keywords). */
  search: string;
}

/** What an AI tool needs to know about the other tools: for the "Send to…" menu and the hand-over message. */
export interface ToolPeer {
  slug: string;
  name: string;
  /** True when this AI tool can receive text from another tool. */
  handoff: boolean;
}

/** URL form of a category for the tools page filter (?cat=media-and-documents). */
export const slugCat = (c: ToolCategory) => c.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
