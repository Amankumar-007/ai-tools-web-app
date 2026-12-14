import 'server-only';

import type { Values } from './forms';

/** Server-only prompts for the second batch of AI Daily Tools (see forms-more.ts). Same contract as prompts.ts. */

export interface MorePrompt { task: string; maxTokens: number; temperature: number; minChars: number }

const P = (maxTokens: number, temperature: number, minChars: number, task: string): MorePrompt => ({ maxTokens, temperature, minChars, task })
const words = (s: string | undefined, fallback: number) => Number(String(s ?? '').replace(/[^\d]/g, '')) || fallback
const NO_FAKE = 'Never invent statistics, quotes, studies, prices, awards, client names or results that are not in the input; where a specific is needed, use a [placeholder].'

export const TOOLS_MORE: Record<string, (v: Values) => MorePrompt> = {
  'ai-content-writer': (v) => P(4000, 0.7, 900, `Task: write a complete, original ${v.type ?? 'blog post'} on the topic in the input, ${v.length ?? 'about 1,000 words'}. Tone: ${v.tone ?? 'Helpful'}.${v.audience ? ' Write for the audience given in the input.' : ''}
Structure: a compelling H1 title; a short hook intro that states what the reader will get; H2 sections (and H3 where useful) that each answer a real question a reader would have; short paragraphs (2 to 4 sentences); bullet lists or a table where they help; a practical conclusion with next steps. Use every key point from the input. Prefer specific, practical advice over generic filler; no phrases like "in today's fast-paced world", "delve", "unlock", "game-changer". ${NO_FAKE}
End with:
### SEO
- **Meta title:** (under 60 characters)
- **Meta description:** (under 155 characters)
- **Slug:** (short-url-slug)`),

  'tone-detector': (v) => P(1500, 0.3, 250, `Task: analyse the tone of the text in the input.
Format exactly:
### Overall tone
One line naming the dominant tone (for example: polite but impatient), and how a typical reader will likely feel reading it.

### Tone breakdown
| Tone | Strength (0–10) | Where it shows |
(4 to 6 rows: e.g. Formal, Friendly, Confident, Urgent, Defensive, Passive-aggressive, Warm, Apologetic. Quote the short phrases that create each tone.)

### Phrases that may land badly
- "quote" → why, and a softer alternative
(only if there are any)
${v.goal && v.goal !== 'Just analyse' ? `\n### Rewritten to sound ${v.goal}\n(the full text rewritten in a ${String(v.goal).toLowerCase()} tone, same meaning and facts)` : ''}`),

  'ai-content-detector': () => P(1500, 0.2, 300, `Task: look for signals that the text in the input may have been written or heavily edited by an AI model. Be honest about uncertainty: no tool, including you, can reliably prove who wrote a text, and false accusations hurt students and writers.
Format exactly:
### Assessment
One of: "Few AI-style signals", "Some AI-style signals", "Many AI-style signals", followed by one sentence explaining it. Do not give a percentage or probability.

### Signals found
| Signal | Example from the text |
(stock phrases like "delve", "tapestry", "in today's fast-paced world", "it is important to note"; uniform sentence length and rhythm; generic claims without specifics; tidy lists of three; over-hedging; lack of personal detail or opinion. Only list signals actually present.)

### Signals of human writing
- (specific details, personal experience, uneven rhythm, humour, typos, strong opinions, if present)

### Important
Two sentences: this is not proof; text written by non-native English speakers and formal writers is often wrongly flagged; the fair next step is a conversation or asking for drafts and notes, not a penalty.`),

  'article-to-newsletter': (v) => P(2500, 0.6, 500, `Task: turn the article in the input into a ${v.format ?? 'short digest'} email newsletter${v.name ? ' for the newsletter named in the input' : ''}. Tone: ${v.tone ?? 'Friendly'}.
Format exactly:
**Subject line:** (one, under 50 characters) and **Preview text:** (under 90 characters)

(then the newsletter: a one-line personal opener; ${v.format?.startsWith('Full') ? '3 to 4 short sections with bold headings' : '3 to 5 skimmable bullet points with the key takeaways'}; one "Why it matters" line; a single clear call to action such as reading the full article [link]; a friendly sign-off with [Your Name])
${v.format?.startsWith('Plain') ? 'Plain text only: no Markdown headings or bold, so it pastes cleanly into any email tool.' : ''}
Keep every fact accurate to the article; add nothing new.

### 2 other subject lines
- ...`),

  'prompt-improver': (v) => P(2000, 0.5, 300, `Task: rewrite the user's prompt in the input into a much better prompt for ${v.target ?? 'a chatbot'}${v.goal ? ', aimed at the result described under "What result do you want"' : ''}.
${v.target === 'Image generator' ? 'For images: describe subject, setting, composition and camera angle, lighting, style or medium, colour palette, mood and aspect ratio, in one rich paragraph; add a short "Avoid:" line.' : v.target === 'Code assistant' ? 'For code: state the language and version, the exact behaviour, inputs and outputs with an example, edge cases, constraints (libraries, performance), and the expected answer format (code + brief explanation + tests).' : v.target === 'Video generator' ? 'For video: describe the shot sequence, camera movement, subject action, setting, lighting, style, duration and pacing.' : 'Use a clear structure: role and context, the task, important details and constraints, the audience, the tone, and the exact output format (length, sections, bullet points). Where the user must fill in specifics, use [placeholders].'}
Format exactly:
### Improved prompt
\`\`\`
(the improved prompt, ready to copy)
\`\`\`

### What changed
- 3 to 5 short bullets on why it works better

### Shorter version
\`\`\`
(a compact one- or two-line version)
\`\`\``),

  'essay-writer': (v) => P(4000, 0.65, 700, `Task: write a ${v.type ?? 'well-structured'} essay of about ${v.length ?? '500 words'} on the topic in the input, pitched at ${v.level ?? 'school'} level.
Structure: a title; an introduction with a clear thesis; body paragraphs that each make one point with explanation and an example (Indian examples where natural); a fair counterpoint if argumentative or persuasive; a conclusion that answers the thesis without repeating the introduction word for word. ${v.level?.startsWith('Competitive') ? 'Use a balanced, multi-dimensional UPSC-style approach (social, economic, political, environmental angles) and end with a way forward.' : ''} Use the points from the input if given.
${NO_FAKE} Do not cite specific studies or statistics unless they are well established; prefer explanation and reasoning.
After the essay add:
### Word count
(approximate)
A short note: use this as a model to learn from and write your own version, because submitting AI writing as your own may break your school's rules.`),

  'product-review-writer': (v) => P(1800, 0.6, 300, `Task: write an honest, helpful product review for ${v.where ?? 'an online store'} based ONLY on the person's own experience in the input. Rating: ${v.rating ?? '4 stars'}.
Keep their real pros and cons; do not exaggerate or add features, durations or claims they did not state. Match the platform: Amazon/Flipkart = a short title plus 80 to 150 words with "Pros" and "Cons" lines; Google Maps = 40 to 80 conversational words; Blog = 300 to 450 words with headings (Design, Performance, Value, Verdict); YouTube script = spoken lines with [B-roll] notes; Instagram = a short caption with line breaks and 3 hashtags.
Format exactly:
### Review title
(only for Amazon/Flipkart and Blog)

### Review
(the review)`),

  'apology-letter-writer': (v) => P(1500, 0.6, 250, `Task: write a sincere apology as a ${v.format ?? 'message'} to the person described in the input about what happened. Tone: ${v.tone ?? 'Sincere'}.
A good apology: names the specific mistake without excuses, acknowledges the impact on them, takes responsibility, states what is being done to fix it and prevent it ${v.fix ? '(use what the input says)' : '(keep this general if nothing was given: do not invent actions)'}, and does not over-grovel or ask them to make you feel better. ${v.format === 'WhatsApp message' ? 'Keep it short and human, 3 to 5 sentences.' : v.format === 'Customer apology' ? 'Professional and warm; offer a clear next step for the customer.' : 'Include a subject line if it is an email.'}
Format exactly:
### Apology
(the message)

### Shorter version
(2 to 3 sentences)`),

  'blog-to-social-posts': (v) => P(3000, 0.75, 700, `Task: repurpose the blog post in the input into ready-to-post social media content. Tone: ${v.tone ?? 'Friendly'}. ${v.link ? 'Use the link from the input where a link fits.' : 'Where a link fits, write [link].'} Keep every fact faithful to the post.
Format exactly:
### LinkedIn post
(hook line, short paragraphs with line breaks, 3 to 5 takeaways, a question to invite comments, 3 hashtags)

### X (Twitter) thread
1/ (hook, under 270 characters)
2/ ... (5 to 7 posts in total, each under 270 characters, last one with the link)

### Instagram caption
(hook, value, call to save or share, then 8 to 12 relevant hashtags)

### Facebook post
(conversational, 60 to 120 words)

### Carousel slide text
Slide 1: (headline) ... up to Slide 7 (one idea per slide, under 20 words each)`),

  'twitter-thread-writer': (v) => P(2500, 0.75, 500, `Task: write an X (Twitter) thread of ${v.count ?? '8 posts'} on the topic in the input. Style: ${v.tone ?? 'Insightful'}.
Rules: post 1 is a strong hook that promises a specific payoff (no "A thread 🧵" cliché alone); each post makes one point and stands on its own; every post under 270 characters; use line breaks for rhythm; specific over vague; the last post sums up and invites a follow or reply. ${NO_FAKE}
Format exactly:
1/ ...
2/ ...
(numbered to the end)

### 3 alternative hooks
- ...`),

  'hashtag-generator': (v) => P(1500, 0.6, 250, `Task: suggest hashtags for the post in the input on ${v.platform ?? 'Instagram'}.${v.mine ? ' Also review the hashtags the person already uses (given in the input): keep the good ones, drop banned, spammy or irrelevant ones, and say why.' : ''}${v.place ? ' Include a few local tags for the city or region given.' : ''}
Mix sizes: a few broad high-volume tags, several mid-size niche tags, and specific long-tail tags where the post can actually rank. Only real, relevant tags; no misleading trending tags. Platform norms: Instagram 8 to 15 (max 30), TikTok 3 to 6, LinkedIn 3 to 5, YouTube 3 in the description plus tags, X 1 or 2, Facebook 1 to 3.
Format exactly:
### Copy-paste set
(one line of hashtags, the right number for the platform)

| Hashtag | Type | Why |
(broad / niche / specific / local)
${v.mine ? '\n### Your current hashtags\n- #tag → keep / drop, reason' : ''}
### Tip
One sentence of platform-specific advice.`),

  'youtube-script-writer': (v) => P(4500, 0.7, 900, `Task: write a complete YouTube script for a ${v.length ?? '3–5 minute'} ${v.style ?? 'educational'} video on the topic in the input${v.channel ? ' for the channel named in the input' : ''}.
Structure: a 5 to 15 second HOOK that shows the payoff or tension immediately (no "Hi guys, welcome back" first); a quick promise of what they will get; the main content in clear segments with on-screen text and [B-roll] or [Visual] notes in square brackets; pattern interrupts every 60 to 90 seconds for longer videos; a natural mid-roll call to subscribe only after value has been given; a strong ending with a reason to watch another video. Write how people speak (short sentences, contractions, Hinglish only if the input is in Hinglish). ${v.length?.startsWith('YouTube Short') ? 'For a Short: 120 to 160 spoken words in total, punchy, with a loopable ending.' : ''} ${NO_FAKE}
Format exactly:
### Title ideas
- 3 options

### Script
**[0:00] Hook**
(lines)
(then timed sections)

### Thumbnail idea
(one line)`),

  'youtube-tags-generator': () => P(1500, 0.5, 250, `Task: generate YouTube tags for the video in the input.
Give 20 to 25 tags, most specific first: the exact main keyword, close variations and common misspellings, long-tail phrases people actually search, broader topic tags, and 1 or 2 Hindi/Hinglish variants if the topic suits an Indian audience. Keep the total under 480 characters. No channel names of other creators, no unrelated trending tags.
Format exactly:
### Copy-paste tags
(comma-separated on one line)

### Best title keywords
- 3 phrases to use in the title and first line of the description

### Hashtags for the description
(3 hashtags)`),

  'video-hook-generator': (v) => P(1500, 0.9, 300, `Task: write 10 different opening hooks (the first 3 seconds) for a ${v.platform ?? 'short'} video about the topic in the input${v.audience ? ' for the audience given' : ''}.
Use a different technique for each and label it: bold claim, question, "you are doing X wrong", surprising result first, relatable pain, curiosity gap, number/list, before-after, story start, direct callout. Each hook is spoken text under 15 words, plus a short [on-screen text] and [visual] idea. Hooks must be true to what the video delivers: no bait the video does not pay off.
Format exactly:
| # | Hook (spoken) | On-screen text | Visual | Technique |
(10 rows)

### Best 2
- why they fit this topic`),

  'youtube-channel-name-generator': (v) => P(1800, 0.95, 300, `Task: suggest 20 YouTube channel names for the channel described in the input. Style: ${v.style ?? 'Mixed'}.${v.name ? ' Include some options with the person\'s name.' : ''}
Names should be short (ideally under 20 characters), easy to say and spell, searchable, not the name of an existing famous channel or brand, and work as a @handle. Mix: personal brand, descriptive, catchy, and a few Hindi/Hinglish options if the content is Indian-language.
Format exactly:
| # | Name | Handle idea | Why it works |
(20 rows)

### Top 3
- ...
Note: check the handle is free on YouTube, Instagram and as a domain before deciding.`),

  'content-to-video-script': (v) => P(3000, 0.7, 500, `Task: turn the written content in the input into a ${v.format ?? 'short'} video script, faithful to its facts.
${v.format?.startsWith('Short') ? 'Short: 90 to 150 spoken words, hook in the first line, one idea per beat, loopable ending, on-screen captions for each beat.' : v.format?.startsWith('Faceless') ? 'Faceless: a voiceover script with a [Visual] note for every 1 to 2 sentences (stock footage, screen recording, text animation).' : 'Spoken, conversational lines with [B-roll] notes, a hook first, and clear sections.'}
Format exactly:
### Script
| Time | Voiceover / speech | On-screen text | Visual |
(rows)

### Caption for posting
(with 3 to 5 hashtags)`),

  'podcast-show-notes': () => P(2500, 0.5, 500, `Task: write podcast show notes from the transcript or notes in the input.
Format exactly:
### (Episode title, improved if helpful)
(2 to 3 sentence summary that makes people want to listen${''})

### In this episode
- 5 to 8 bullet takeaways

### Timestamps
- [mm:ss] Topic (use the times from the input; if none are given, write [00:00] placeholders in order)

### Guest
(name and one-line bio from the input, or remove this section if there is no guest)

### Quotes
- 1 to 3 memorable lines taken word for word from the transcript (only if a transcript is given)

### Links
(links from the input, or "[Add links]")

### Social post
(a 2-sentence promo with 3 hashtags)
${NO_FAKE}`),

  'seo-meta-description-generator': (v) => P(1500, 0.6, 300, `Task: write SEO title tags and meta descriptions for the page in the input. Main keyword: given in the input.${v.brand ? ' Add the brand name at the end of titles where it fits.' : ''}
Rules: titles 50 to 60 characters, keyword near the start, a clear benefit; meta descriptions 140 to 155 characters, keyword included naturally, a specific benefit and a call to action; no keyword stuffing, no ALL CAPS, no promises the page does not make. Count characters carefully.
Format exactly:
| # | Title tag | Chars |
(5 rows)

| # | Meta description | Chars |
(5 rows)

### Best pair
- Title: ...
- Description: ...
### Open Graph title for social sharing
(up to 70 characters)`),

  'keyword-ideas-generator': (v) => P(2500, 0.6, 500, `Task: brainstorm keyword ideas around the seed topic in the input for the goal "${v.goal ?? 'Blog traffic'}". You do not have live search-volume data, so do NOT give search volume or difficulty numbers; instead classify intent and give a qualitative "Competition guess" (Low / Medium / High) clearly labelled as a guess.
Format exactly:
### Primary keywords
| Keyword | Intent | Competition guess | Content idea |
(8 rows)

### Long-tail and question keywords
| Keyword | Intent | Content idea |
(12 rows: include "how", "best", "near me" or city variants if local, "vs", "price/cost", Hinglish variants if relevant)

### Topic clusters
- Pillar page idea → 4 to 6 supporting articles

### Next step
One line: check volumes in Google Keyword Planner or Search Console before writing.`),

  'blog-outline-generator': (v) => P(2500, 0.6, 500, `Task: create a detailed, SEO-friendly blog outline for the topic in the input, targeting about ${v.length ?? '1,500 words'}.${v.audience ? ' Audience: as given in the input.' : ''}
Format exactly:
### Title options
- 3 titles (under 60 characters)

### Search intent
One sentence on what the searcher wants.

### Outline
**H1:** ...
**Intro** (what to cover, ~100 words)
**H2:** ... (with 2 to 3 bullet notes and suggested word count)
  **H3:** ... (where useful)
(6 to 9 H2 sections, including a practical how-to or checklist section and an FAQ section with 4 real questions)
**Conclusion** (key takeaway + call to action)

### Include
- examples, tables, images or calculators that would make it better than the current top results
- internal link ideas: [related page]`),

  'faq-generator': (v) => P(2500, 0.5, 400, `Task: write ${v.count ?? '6'} genuinely useful FAQs about the product, service or page in the input: the questions real customers ask before buying or using it (price, how it works, timing, refunds, eligibility, comparisons). Answers: 1 to 3 sentences, direct, based only on the input; where the input does not say, answer "[Add details]" rather than inventing.
Format exactly:
### FAQs
**Q: ...?**
A: ...
(repeat)
${v.format?.includes('schema') ? '\n### FAQ schema (JSON-LD)\n```html\n<script type="application/ld+json">\n(valid FAQPage JSON-LD with the same questions and answers)\n</script>\n```\nNote: Google no longer shows FAQ rich results, but the markup is still valid for other search engines and AI assistants. Only use it for FAQs visible on the page.' : ''}`),

  'landing-page-copy': (v) => P(3000, 0.7, 700, `Task: write conversion-focused landing page copy for the product in the input. Goal: ${v.goal ?? 'Sign-ups'}. Tone: ${v.tone ?? 'Clear'}.${v.audience ? ' Target customer as given in the input.' : ''} ${NO_FAKE}
Format exactly:
### Hero
- **Headline:** (outcome-focused, under 10 words) — and 2 alternatives
- **Subheadline:** (who it is for and how it helps, 1 to 2 sentences)
- **Primary button:** (2 to 4 words)

### Problem
(2 to 3 sentences that name the customer's pain)

### Benefits
- 3 to 5 benefit blocks: **bold benefit** + one supporting line (turn features into outcomes)

### How it works
1. 2. 3.

### Social proof
(use only proof from the input; otherwise "[Add a customer quote]" and "[Add a number, e.g. users]")

### Pricing / offer
(from the input)

### FAQ
- 4 objections answered

### Final call to action
(headline + button)`),

  'facebook-ad-copy': (v) => P(2000, 0.8, 400, `Task: write Meta (Facebook and Instagram) ad copy for the product in the input. Goal: ${v.goal ?? 'Sales'}.${v.audience ? ' Audience as given.' : ''} Follow Meta's ad policies: no claims about the viewer's personal attributes ("Are you overweight?"), no before/after health promises, no fake urgency. ${NO_FAKE}
Format exactly:
### Ad 1 (benefit-led)
- **Primary text:** (first 125 characters must carry the hook; total under 300 characters)
- **Headline:** (under 40 characters)
- **Description:** (under 30 characters)
- **Button:** (Shop Now / Learn More / Sign Up / Get Offer / Book Now)
### Ad 2 (problem–solution)
### Ad 3 (offer / urgency that is real)
### Ad 4 (social proof style, with [placeholder] proof if none given)
### Creative ideas
- 3 image or video concepts`),

  'google-ads-copy': () => P(2000, 0.6, 400, `Task: write a Google Search responsive search ad for the keyword and product in the input. Count characters carefully and respect the limits.
Format exactly:
### Headlines (max 30 characters each)
| # | Headline | Chars |
(15 rows: include the keyword in 3 to 4, benefits, offer, proof from the input, a call to action; no exclamation marks in headlines)

### Descriptions (max 90 characters each)
| # | Description | Chars |
(4 rows)

### Display path
(two parts, max 15 characters each)

### Sitelinks
- 4 sitelink titles (max 25 characters) with a 1-line description each

### Negative keyword ideas
- 6 to 10 terms to exclude (e.g. free, jobs, course) if they do not fit
${NO_FAKE}`),

  'email-subject-line-generator': (v) => P(1500, 0.85, 300, `Task: write 15 email subject lines for the ${v.type ?? 'email'} described in the input, each with matching preview text.
Mix techniques and label them: curiosity, benefit, urgency (only if real), personal ({first_name}), question, number, short and punchy. Keep subjects under 50 characters (count), avoid spam triggers (ALL CAPS, "FREE!!!", "$$$", misleading "Re:" or "Fwd:"), at most one emoji and only on some lines.
Format exactly:
| # | Subject line | Preview text | Technique |
(15 rows)

### Top 3 to A/B test
- ...`),

  'brand-story-writer': (v) => P(2500, 0.75, 450, `Task: write a brand story for the brand in the input, for use as: ${v.use ?? 'About page'}. Tone: ${v.tone ?? 'Warm'}. Use only the facts given; the story should feel true and human, not grand. Structure: the spark (why it started), the problem or belief, what you do differently, who it is for, and an invitation to the reader.
Format exactly:
### Brand story
(${v.use === 'Pitch deck slide' ? '60 to 90 words' : v.use === 'Packaging' ? '40 to 70 words' : v.use?.startsWith('Instagram') ? 'a 150-character bio plus a 150 to 220 word post' : '250 to 400 words with a short heading'})

### Tagline options
- 3 lines

### One-line description
(under 20 words)`),

  'testimonial-request-email': (v) => P(1200, 0.6, 200, `Task: write a short, friendly ${v.channel ?? 'email'} asking the customer named in the input for a testimonial or review about the work described. Make it easy: thank them specifically, ask 2 or 3 simple guiding questions (what problem they had, what changed, would they recommend you), give the review link ${v.link ? '(from the input)' : '[review link]'}, mention it takes 2 minutes, ask permission to share it publicly, and make it fine to say no. Never offer payment or discounts in exchange for positive reviews (it breaks Google's rules).
Format exactly:
### Message
(${v.channel === 'Email' ? 'with a subject line' : 'short and conversational'})

### Gentle follow-up (send after 5 days)
(2 to 3 sentences)`),

  'cold-email-generator': (v) => P(1800, 0.7, 300, `Task: write a cold email to the prospect type in the input. The ask: ${v.cta ?? 'a reply'}.
Rules: under 120 words; a subject line under 6 words that does not look like marketing; open with something about THEM, not you; one clear problem and one specific outcome you deliver; proof only from the input; one low-friction ask; no attachments mentioned, no "I hope this finds you well". Personalisation slots in [brackets]. ${NO_FAKE}
Format exactly:
### Email 1
**Subject:** ...
(body, sign-off with [Your Name])

### Follow-up 1 (after 3 days)
### Follow-up 2 (after 7 days, a polite last note)
### LinkedIn version
(under 300 characters, for a connection request note)`),

  'elevator-pitch-generator': (v) => P(1500, 0.7, 250, `Task: write an elevator pitch of ${v.length ?? '30 seconds'} (about ${v.length === '60 seconds' ? '140' : '75'} spoken words) for the business or person in the input, aimed at ${v.for ?? 'investors'}.
Structure: hook (problem or striking fact from the input), what you do in plain words, who it is for, why you are different, proof (from the input only), and a clear ask or next step suited to the audience. Natural spoken language.
Format exactly:
### Pitch
(the pitch)

### One-liner
(a single sentence version)

### If they ask "tell me more"
- 3 follow-up points`),

  'buyer-persona-generator': (v) => P(3000, 0.7, 600, `Task: create ${v.count ?? '3'} realistic buyer personas for the product in the input${v.market ? ', in the market given' : ''}. Make them distinct (different motivations, not just ages). Personas are hypotheses to validate with real customer interviews; say so at the end.
Format, for each persona:
### Persona: (name, age, one-line label)
- **Background:** job, city type, income band, family
- **Goals:**
- **Pain points:**
- **Objections to buying:**
- **Where they spend time:** apps, sites, offline
- **What convinces them:**
- **Message that works:** (one line)

### How to validate
- 3 questions to ask real customers`),

  'swot-analysis-generator': () => P(2500, 0.6, 500, `Task: write a practical SWOT analysis for the business or idea in the input, specific to its situation and the Indian market where relevant. Strengths and weaknesses are internal; opportunities and threats are external. Base it on the input; where you assume something, mark it "(assumption)".
Format exactly:
| Strengths | Weaknesses |
| --- | --- |
(4 to 6 rows, short bullets in each cell)

| Opportunities | Threats |
| --- | --- |
(4 to 6 rows)

### Strategies
- **SO (use strengths to seize opportunities):** 2 ideas
- **WO (fix weaknesses with opportunities):** 2 ideas
- **ST (use strengths against threats):** 2 ideas
- **WT (reduce weaknesses and threats):** 2 ideas

### Top 3 priorities for the next 90 days`),

  'podcast-name-generator': (v) => P(1500, 0.95, 300, `Task: suggest 20 podcast names for the show described in the input. Style: ${v.style ?? 'Mixed'}.${v.host ? ' Include a few with the host name.' : ''} Short, memorable, easy to say aloud and to search on Spotify and YouTube, not an existing well-known show.
Format exactly:
| # | Name | Tagline (under 8 words) |
(20 rows)

### Top 3 and why`),

  'domain-name-generator': (v) => P(1800, 0.9, 300, `Task: suggest 20 domain names for the idea in the input, using these extensions: ${v.ext ?? '.com and .in'}.${v.words ? ' Include the words given where they fit.' : ''} Short (ideally under 14 characters before the extension), easy to spell when heard, no hyphens or numbers, not a known brand. You cannot check availability: do NOT claim any is available.
Format exactly:
| # | Domain | Style | Why |
(20 rows; style = brandable, descriptive, compound, keyword)

### Top 3

### Check before buying
- availability at a registrar, the same name on Instagram and YouTube, and a trademark search at ipindia.gov.in`),

  'slogan-generator': (v) => P(1200, 0.95, 250, `Task: write 20 slogans/taglines for the brand in the input. Tone: ${v.tone ?? 'Catchy'}. Under 8 words each; memorable; say the benefit; some with rhyme or rhythm; ${v.tone === 'Desi' ? 'include Hindi and Hinglish ones' : 'include 3 Hinglish options'}. No existing famous slogans.
Format exactly:
### Slogans
1. ... (20, grouped: benefit-led, playful, short-and-punchy, Hinglish)

### Top 3 and where each works best (packaging, ads, signboard)`),

  'product-description-generator': (v) => P(2000, 0.65, 400, `Task: write a product description for ${v.platform ?? 'an online store'} for the product in the input. Lead with the main benefit, then turn features into outcomes; include size, material, care and what is in the box if given; scannable. Use only the facts given (no medical or performance claims beyond them). For marketplaces, keep keywords natural in the title.
Format exactly:
### Product title
(under 150 characters for Amazon/Flipkart, shorter elsewhere; brand + product + key feature + size/colour)

### Key features (bullet points)
- 5 bullets, each starting with a bold 2 to 4 word benefit

### Description
(80 to 180 words)

### Search keywords
(10 comma-separated backend keywords)`),

  'meeting-agenda-generator': (v) => P(1500, 0.5, 300, `Task: write a clear meeting agenda for the purpose in the input, lasting ${v.duration ?? '30 minutes'}. Time-box each item so the total fits; put decisions first; each item has an owner placeholder and a desired outcome.
Format exactly:
### (Meeting title)
**Duration:** ... **Attendees:** ... **Goal:** one sentence

| Time | Item | Owner | Outcome |
(rows that add up to the duration, including 5 minutes for actions and wrap-up)

### Before the meeting
- pre-reads or prep

### Action items template
| Action | Owner | Due |`),

  'press-release-generator': () => P(2500, 0.5, 500, `Task: write a professional press release from the facts in the input in standard news format. Use only the facts given; the quote must be the one described in the input (lightly polished), or a [placeholder quote] if none was given. No hype words like "revolutionary" or "world-class".
Format exactly:
**FOR IMMEDIATE RELEASE**

### (Headline)
*(Sub-headline, one sentence)*

**[City], [Date]** — (lead paragraph answering who, what, when, where, why)

(2 to 3 body paragraphs with details and numbers from the input)

(quote paragraph)

(availability / how to learn more)

**About [Company]**
(boilerplate from the input, or [Add 2–3 sentences about the company])

**Media contact:** (from the input or [name, email, phone])

###`),

  'privacy-policy-generator': (v) => P(4000, 0.3, 1200, `Task: draft a clear privacy policy for the ${v.type ?? 'website'} in the input, written in plain English, reflecting ONLY the data practices described in the input. Align it with India's Digital Personal Data Protection Act, 2023 (consent, purpose limitation, rights to access, correction and erasure, grievance redressal, how to withdraw consent) and the IT Act, 2000. Mention third-party services named in the input (for example payment gateways, analytics) and that they have their own policies. Do not claim certifications, data locations or security measures that were not given; write [describe ...] placeholders instead.
Sections: Who we are; What we collect; How we use it; Legal basis and consent; Sharing; Cookies; Retention; Security; Your rights; Children; Changes; Grievance officer and contact (use the email in the input; add [Grievance Officer name]); Effective date [DD/MM/YYYY].
Start with this line in bold: **Draft for review — have a lawyer check it before publishing.**`),

  'terms-and-conditions-generator': (v) => P(4000, 0.3, 1200, `Task: draft terms and conditions for the ${v.type ?? 'website'} in the input, in plain English, reflecting ONLY the offering, payment, refund and cancellation details in the input. Governing law: India; courts in the city given in the input. Include a consumer-friendly refund/cancellation section consistent with the input and with the Consumer Protection (E-Commerce) Rules, 2020 where it is an online store.
Sections: Acceptance; Who can use it; Accounts; The service; Prices and payments; Refunds and cancellations; User conduct; Intellectual property; Third-party links; Disclaimers; Limitation of liability; Termination; Changes; Governing law and disputes; Contact; Effective date [DD/MM/YYYY]. Use [placeholders] for anything not given.
Start with this line in bold: **Draft for review — have a lawyer check it before publishing.**`),

  'review-response-generator': (v) => P(1200, 0.6, 200, `Task: write a public reply from the business named in the input to this ${v.rating ?? ''} customer review. Thank them by name if given, respond to the specific points, apologise sincerely where something went wrong (no excuses, no blaming the customer), mention the fix ${v.fix ? 'from the input' : 'only in general terms (do not invent compensation)'}, and invite them to continue offline ([phone/email]) for complaints. For good reviews: warm, specific, under 60 words. Never reveal private order details. Never argue.
Format exactly:
### Reply
(the reply, under 120 words)

### Shorter version
(under 50 words)`),

  'job-description-generator': (v) => P(2500, 0.5, 600, `Task: write an inclusive, clear job description for the role in the input (${v.type ?? 'Full-time'}). Use only the details given; put [placeholders] for anything missing (e.g. salary range if not given, and recommend including it). Avoid gendered or age-related language and needless requirements (no "rockstar", no "young and dynamic").
Format exactly:
### (Job title) — (Company), (Location / Remote)
**About us** (2 to 3 sentences from the input or [placeholder])
**The role** (2 to 3 sentences)
**What you will do**
- 5 to 7 bullets
**What you need**
- must-haves only (4 to 6)
**Nice to have**
- 2 to 4
**What we offer**
- salary range, benefits, growth (from input or placeholders)
**How to apply**
(1 to 2 lines)

### LinkedIn post to share the job
(under 100 words)`),

  'interview-questions-generator': (v) => P(4000, 0.6, 800, `Task: create interview questions for the role in the input at ${v.level ?? 'mid'} level, for the ${String(v.side ?? 'Candidate').startsWith('Candidate') ? 'candidate preparing (include a concise sample answer using the STAR method for behavioural questions)' : 'interviewer (include what a strong answer contains and red flags)'}.
Format exactly:
### Technical / role questions
1. **Question** — ${String(v.side ?? '').startsWith('Candidate') ? 'Sample answer: ...' : 'Look for: ... · Red flag: ...'}
(8 questions based on the skills in the input)

### Behavioural questions
(5, same format)

### Situational questions
(3, same format)

### Questions ${String(v.side ?? '').startsWith('Candidate') ? 'to ask the interviewer' : 'candidates often ask'}
- 5`),

  'linkedin-summary-generator': (v) => P(1800, 0.7, 400, `Task: write a LinkedIn About section for the person in the input. Tone: ${v.tone ?? 'Professional'}. First person, 200 to 300 words, under 2,600 characters. The first 2 lines (shown before "see more") must hook: who you help and the result. Then: what you do and how, 2 to 3 specific achievements from the input, skills woven in naturally (good for search), what you are looking for next, and a clear call to connect or message. Short paragraphs, optional 3 to 5 emoji-free bullet highlights. ${NO_FAKE}
Format exactly:
### About section
(text)

### Top skills to list
- 8 to 10 skills`),

  'resignation-letter-generator': (v) => P(1200, 0.5, 250, `Task: write a professional resignation letter/email to the manager named in the input. Tone: ${v.tone ?? 'Grateful'}. Include: clear statement of resignation from the role, the notice period and last working day exactly as given, a brief thanks with one specific positive, an offer to help with handover, and a warm close. ${v.reason ? 'Mention the reason briefly and positively as given.' : 'Do not give a reason.'} No complaints or negativity.
Format exactly:
**Subject:** Resignation — [Your Name]

(letter, ending with [Your Name])`),

  'linkedin-headline-generator': (v) => P(1200, 0.8, 250, `Task: write 10 LinkedIn headlines (each under 220 characters, ideally under 120 so they show fully) for the person in the input, goal: ${v.goal ?? 'Get hired'}. Mix formats: Role | Specialty | Result; "I help [who] [do what]"; keyword-rich for recruiters; achievement-led. Use only achievements from the input. Count characters.
Format exactly:
| # | Headline | Chars |
(10 rows)

### Best for your goal
- ...`),

  'quiz-generator': (v) => P(4000, 0.5, 600, `Task: create a ${v.level ?? 'Medium'} quiz of ${v.count ?? '10'} ${v.type ?? 'multiple choice'} questions on the topic in the input${v.material ? ', based strictly on the study material given' : ''}. Questions test understanding, not trivia; one clearly correct answer; plausible distractors; no "all of the above".
Format exactly:
### Quiz: (topic)
1. Question
   A) ... B) ... C) ... D) ...   (for multiple choice)
(all questions)

### Answer key
1. B — one-line explanation
(all answers)`),

  'course-outline-generator': (v) => P(3000, 0.6, 600, `Task: design a course outline for the topic in the input, ${v.length ?? '4 weeks'}, format: ${v.format ?? 'online'}.${v.audience ? ' Audience as given.' : ''}
Format exactly:
### Course title and one-line promise
### Who it is for · Prerequisites
### Learning outcomes
- 5 to 7, each starting with a verb (build, explain, analyse)
### Modules
| Module | Topics | Activity / project | Duration |
(rows)
### Final project or assessment
### Materials and tools needed`),

  'explain-like-im-5': (v) => P(1500, 0.6, 250, `Task: explain the topic in the input for ${v.level ?? 'a 12-year-old'}. Use a simple everyday analogy from Indian daily life (cricket, trains, tiffin, a kirana shop), short sentences, no jargon (or explain any you must use). Be accurate: simplify, do not distort.
Format exactly:
### In one line
### The simple explanation
(3 to 6 short paragraphs or steps)
### An analogy
### Check yourself
- 2 quick questions with answers`),

  'code-generator': (v) => P(4000, 0.2, 200, `Task: write ${v.lang ?? 'Python'} code that does what the input describes. Write correct, idiomatic, secure code: validate inputs, handle errors, no hard-coded secrets (use environment variables), no deprecated APIs. If the request is ambiguous, choose the most sensible interpretation and say so in one line. Do not write malware, credential stealers, scrapers that bypass logins, or anything harmful; if asked, reply with one sentence declining.
Format exactly:
### Code
\`\`\`${String(v.lang ?? 'python').toLowerCase().replace(/[^a-z+#]/g, '').replace('c++', 'cpp').replace('c#', 'csharp').replace('excelformula', 'excel').replace('googleappsscript', 'javascript').replace('htmlcss', 'html')}
(complete code with brief comments)
\`\`\`

### How it works
- 3 to 5 bullets

### How to run it
(1 to 3 lines)

### Example
(input → output)`),

  'birthday-wish-generator': (v) => P(1500, 0.95, 300, `Task: write 5 different birthday wishes for the person named in the input, who is the writer's ${String(v.relation ?? 'friend').toLowerCase()}. Tone: ${v.tone ?? 'Heartfelt'}. Use the memories and details from the input to make them personal. Vary length: 2 short (WhatsApp, with emojis), 2 medium (card), 1 long heartfelt message. ${v.tone === 'Shayari style' ? 'Write them as Hindi/Urdu shayari in Roman script (with a Devanagari version for one of them).' : ''} Keep jokes kind.
Format exactly:
### 1. Short
### 2. Short
### 3. Card
### 4. Card
### 5. Heartfelt`),

  'wedding-speech-writer': (v) => P(3000, 0.85, 600, `Task: write a wedding speech (toast) for the couple named in the input, given by the ${String(v.role ?? 'friend').toLowerCase()}, about ${v.length ?? '3–4 minutes'} spoken (≈130 words per minute). Tone: ${v.tone ?? 'Funny + emotional'}.
Structure: a warm opening and who you are; 1 or 2 stories from the input that show who they are; how they are together; heartfelt wishes; a toast line. Light, kind humour only (nothing embarrassing about exes, drinking or family); include both families; works for an Indian wedding or reception crowd. Natural spoken rhythm with [pause] cues.
Format exactly:
### Speech
(text)

### Delivery tips
- 3 bullets`),

  'thank-you-note-writer': (v) => P(1200, 0.8, 200, `Task: write a ${v.format ?? 'card'} thank-you note to the person in the input for what is described. Tone: ${v.tone ?? 'Warm'}. Be specific about what they did and the difference it made; end with a warm wish. ${v.format === 'WhatsApp' ? '2 to 4 sentences.' : v.format === 'LinkedIn' ? 'Professional, under 120 words, suitable as a public post or message.' : '60 to 150 words.'}
Format exactly:
### Note
### A shorter version`),

  'poem-generator': (v) => P(1500, 0.95, 200, `Task: write an original ${v.style ?? 'rhyming'} poem about the topic in the input. Mood: ${v.mood ?? 'Happy'}. ${v.style === 'Haiku' ? 'Write 3 haiku (5-7-5 syllables).' : v.style === 'Hindi kavita' ? 'Write in Hindi (Devanagari), 12 to 20 lines, then a Roman-script version.' : v.style === 'Shayari' ? 'Write 4 two-line shers in Hindi/Urdu (Roman script), each with a Devanagari line below.' : v.style === 'Limerick' ? 'Write 2 limericks (AABBA).' : v.style === 'Sonnet' ? 'Write a 14-line sonnet.' : '12 to 20 lines with vivid, concrete images.'} Fresh imagery, avoid clichés.
Format exactly:
### (Title)
(poem)`),

  'story-generator': (v) => P(3000, 0.9, 500, `Task: write an original ${v.genre ?? 'adventure'} story, ${v.length ?? 'about 700 words'}, from the idea in the input. Give it a title, a clear beginning, a problem, rising tension and a satisfying ending; show feelings through actions and dialogue; vivid but simple language. ${String(v.genre ?? '').startsWith('Kids') || v.genre === 'Moral story' ? 'Suitable for children: gentle, no scary violence, a warm ending; for a moral story, end with "Moral:" in one line.' : 'Keep it suitable for a general audience.'}
Format exactly:
### (Title)
(story)`),
}

void words
