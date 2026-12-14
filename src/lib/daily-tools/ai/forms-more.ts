/**
 * Forms of the second batch of AI Daily Tools (December 2026). Same rules as forms.ts: the browser renders these,
 * the server validates every request against them, and the prompts live server-side in prompts-more.ts.
 */
import type { AiToolSpec, FieldDef } from './forms';

const opts = (...labels: string[]) => labels.map((l) => ({ value: l, label: l }));
const sel = (id: string, label: string, ...labels: string[]): FieldDef => ({ id, label, kind: 'select', options: opts(...labels), default: labels[0] });
const tone = (...labels: string[]) => sel('tone', 'Tone', ...labels);
const text = (id: string, label: string, placeholder = '', required = false, max = 300): FieldDef => ({ id, label, kind: 'text', required, max, placeholder });
const area = (id: string, label: string, placeholder = '', required = false, max = 3000, rows = 4): FieldDef => ({ id, label, kind: 'textarea', required, max, rows, placeholder });

type Spec = Omit<AiToolSpec, 'slug' | 'language'> & { language?: AiToolSpec['language'] };
const S = (specs: Record<string, Spec>): Record<string, AiToolSpec> =>
  Object.fromEntries(Object.entries(specs).map(([slug, s]) => [slug, { slug, language: 'output', ...s }]));

export const AI_SPECS_MORE: Record<string, AiToolSpec> = S({
  // ───────────── Writing
  'ai-content-writer': {
    action: 'Write content', resultTitle: 'Your content', handoffField: 'points',
    fields: [text('topic', 'Topic or title', 'e.g. How to start a cloud kitchen in India', true), sel('type', 'Type', 'Blog post', 'Article', 'Web page copy', 'Product guide', 'Listicle', 'News-style update'), area('points', 'Key points, facts or keywords to include (optional)', 'Numbers, sources, examples you want used', false, 3000, 4), text('audience', 'Who is it for? (optional)', 'e.g. first-time founders'), tone('Helpful', 'Professional', 'Conversational', 'Persuasive', 'Witty'), sel('length', 'Length', 'About 600 words', 'About 1,000 words', 'About 1,500 words')],
    example: { topic: 'How to start a cloud kitchen in India', type: 'Blog post', points: 'FSSAI licence, Swiggy and Zomato listing, start with 1 cuisine, rent a small kitchen in a residential area', audience: 'Home cooks thinking of a food business', tone: 'Helpful', length: 'About 1,000 words' },
  },
  'tone-detector': {
    action: 'Detect tone', resultTitle: 'Tone analysis', handoffField: 'text',
    fields: [area('text', 'Text to analyse', 'Paste an email, message, post or review', true, 6000, 6), sel('goal', 'How do you want it to sound? (optional)', 'Just analyse', 'Professional', 'Friendly', 'Confident', 'Polite', 'Empathetic', 'Persuasive')],
    example: { text: 'As I mentioned in my last three emails, the invoice is still unpaid. Please clear it by Friday or we will have to pause the work.', goal: 'Polite' },
  },
  'ai-content-detector': {
    action: 'Check text', resultTitle: 'AI-writing signals', handoffField: 'text',
    fields: [area('text', 'Text to check (at least a paragraph)', 'Paste an essay, article or answer', true, 8000, 8)],
    example: { text: 'In today\'s fast-paced digital landscape, it is crucial to leverage innovative strategies. Furthermore, embracing a holistic approach can unlock unprecedented opportunities. Ultimately, success hinges on adaptability, collaboration, and a commitment to continuous improvement.' },
  },
  'article-to-newsletter': {
    action: 'Make newsletter', resultTitle: 'Your newsletter', handoffField: 'article',
    fields: [area('article', 'Article, blog post or notes', 'Paste the full text', true, 12000, 8), text('name', 'Newsletter name (optional)', 'e.g. The Friday Brief'), tone('Friendly', 'Professional', 'Witty', 'Calm'), sel('format', 'Format', 'Short digest (2-minute read)', 'Full issue with sections', 'Plain-text email')],
    example: { article: 'UPI crossed 20 billion transactions in a month for the first time. Small merchants now take more UPI than cash in many cities. The next push is credit on UPI, where banks offer small credit lines that work like a card...', name: 'Money Matters Weekly', tone: 'Friendly', format: 'Short digest (2-minute read)' },
  },
  'prompt-improver': {
    action: 'Improve prompt', resultTitle: 'Better prompt', handoffField: 'prompt',
    fields: [area('prompt', 'Your prompt', 'e.g. write a post about our new cafe', true, 4000, 5), sel('target', 'For', 'Any chatbot (ChatGPT, Gemini, Claude)', 'Image generator', 'Code assistant', 'Video generator'), text('goal', 'What result do you want? (optional)', 'e.g. 3 Instagram captions, casual tone')],
    example: { prompt: 'write a post about our new cafe', target: 'Any chatbot (ChatGPT, Gemini, Claude)', goal: 'Instagram post to announce opening day' },
  },
  'essay-writer': {
    action: 'Write essay', resultTitle: 'Your essay', handoffField: 'points',
    fields: [text('topic', 'Essay topic', 'e.g. Role of technology in Indian agriculture', true), sel('type', 'Type', 'Argumentative', 'Expository', 'Descriptive', 'Narrative', 'Persuasive', 'Compare and contrast'), sel('level', 'Level', 'School (class 8–10)', 'School (class 11–12)', 'College', 'Competitive exam (UPSC style)'), sel('length', 'Length', '300 words', '500 words', '800 words', '1,200 words'), area('points', 'Points or arguments to include (optional)', '', false, 2000, 3)],
    example: { topic: 'Role of technology in Indian agriculture', type: 'Expository', level: 'School (class 11–12)', length: '500 words' },
  },
  'product-review-writer': {
    action: 'Write review', resultTitle: 'Your review', handoffField: 'experience',
    fields: [text('product', 'Product or service', 'e.g. boAt Airdopes 141', true), area('experience', 'Your honest experience', 'What you liked, what you did not, how long you used it', true, 3000, 5), sel('rating', 'Your rating', '5 stars', '4 stars', '3 stars', '2 stars', '1 star'), sel('where', 'Where will you post it?', 'Amazon / Flipkart', 'Google Maps', 'Blog', 'YouTube script', 'Instagram')],
    example: { product: 'boAt Airdopes 141', experience: 'Used for 3 months. Battery easily lasts 2 days of office calls. Bass is good for the price. Mic is average in traffic. Case feels a bit cheap.', rating: '4 stars', where: 'Amazon / Flipkart' },
  },
  'apology-letter-writer': {
    action: 'Write apology', resultTitle: 'Your apology', handoffField: 'what',
    fields: [area('what', 'What happened?', 'e.g. I missed the client meeting because I mixed up the time', true, 2000, 4), text('to', 'To whom?', 'e.g. my manager, a customer, my friend', true), sel('format', 'Format', 'Email', 'Formal letter', 'WhatsApp message', 'Customer apology'), area('fix', 'What will you do to make it right? (optional)', '', false, 1000, 2), tone('Sincere', 'Professional', 'Warm', 'Brief')],
    example: { what: 'I missed the client call at 11 because I had it wrong in my calendar', to: 'My manager', format: 'Email', fix: 'I have set two reminders and already emailed the client to reschedule', tone: 'Professional' },
  },
  // ───────────── Social
  'blog-to-social-posts': {
    action: 'Create posts', resultTitle: 'Social posts', handoffField: 'content',
    fields: [area('content', 'Blog post or article', 'Paste the text (or the main points)', true, 12000, 8), text('link', 'Link to the post (optional)', 'https://...'), tone('Friendly', 'Professional', 'Bold', 'Witty')],
    example: { content: '5 mistakes first-time home buyers make: not checking RERA registration, ignoring the carpet area, forgetting stamp duty and registration costs, taking the longest loan tenure, and skipping a legal check of the title.', tone: 'Friendly' },
  },
  'twitter-thread-writer': {
    action: 'Write thread', resultTitle: 'Your thread', handoffField: 'points',
    fields: [text('topic', 'Thread topic', 'e.g. What I learned growing a newsletter to 10k', true), area('points', 'Key points or story (optional)', '', false, 3000, 4), sel('count', 'Length', '5 posts', '8 posts', '12 posts'), tone('Insightful', 'Story-driven', 'Bold', 'Educational')],
    example: { topic: 'What I learned growing a newsletter to 10,000 readers', points: 'Weekly on Tuesday, replied to every email, one template per issue, cross-posted on LinkedIn, no ads', count: '8 posts', tone: 'Story-driven' },
  },
  'hashtag-generator': {
    action: 'Get hashtags', resultTitle: 'Hashtags', handoffField: 'post',
    fields: [area('post', 'Your post, caption or topic', 'e.g. Homemade mango ice cream recipe, no machine', true, 2500, 4), sel('platform', 'Platform', 'Instagram', 'TikTok', 'LinkedIn', 'YouTube', 'X (Twitter)', 'Facebook'), text('mine', 'Hashtags you already use (optional, we will improve them)', '#food #recipe'), text('place', 'City or region (optional)', 'e.g. Pune')],
    example: { post: 'Homemade mango ice cream with just 3 ingredients, no machine needed', platform: 'Instagram', place: 'Mumbai' },
  },
  // ───────────── YouTube & video
  'youtube-script-writer': {
    action: 'Write script', resultTitle: 'Your script', handoffField: 'points',
    fields: [text('topic', 'Video topic', 'e.g. Best budget phones under ₹15,000', true), sel('length', 'Video length', 'YouTube Short (under 60 s)', '3–5 minutes', '8–10 minutes', '15+ minutes'), sel('style', 'Style', 'Educational', 'Review', 'Story / vlog', 'Tutorial', 'Listicle', 'Explainer'), area('points', 'Points to cover (optional)', '', false, 3000, 3), text('channel', 'Channel name (optional)')],
    example: { topic: '3 money habits that helped me save my first ₹1 lakh', length: '8–10 minutes', style: 'Story / vlog', points: 'Pay yourself first with SIP, track UPI spends weekly, 24-hour rule for online shopping' },
  },
  'youtube-tags-generator': {
    action: 'Generate tags', resultTitle: 'YouTube tags', handoffField: 'about',
    fields: [text('title', 'Video title', '', true), area('about', 'What is the video about? (optional)', '', false, 1500, 3), text('keyword', 'Main keyword (optional)')],
    example: { title: 'How to make crispy dosa at home | No fail batter', about: 'Rice and urad dal ratio, fermentation in winter, getting a thin crispy dosa on a non-stick pan', keyword: 'crispy dosa recipe' },
  },
  'video-hook-generator': {
    action: 'Write hooks', resultTitle: 'Video hooks', handoffField: 'topic',
    fields: [area('topic', 'What is the video about?', 'e.g. 5 Excel tricks that save an hour a day', true, 1500, 3), sel('platform', 'Platform', 'Reels / Shorts / TikTok', 'YouTube long video', 'Ads'), text('audience', 'Who is watching? (optional)')],
    example: { topic: '5 Excel tricks that save an hour a day', platform: 'Reels / Shorts / TikTok', audience: 'Office workers and students' },
  },
  'youtube-channel-name-generator': {
    action: 'Suggest names', resultTitle: 'Channel names', handoffField: 'niche',
    fields: [area('niche', 'What is the channel about?', 'e.g. budget travel in North India, in Hindi', true, 1000, 3), text('name', 'Your name (optional, to include)'), sel('style', 'Style', 'Mixed', 'Personal brand', 'Catchy and fun', 'Professional', 'Hindi / Hinglish')],
    example: { niche: 'Budget travel vlogs across North India, mostly in Hindi', name: 'Aman', style: 'Mixed' },
  },
  'content-to-video-script': {
    action: 'Turn into script', resultTitle: 'Video script', handoffField: 'content',
    fields: [area('content', 'Article, blog post or notes', '', true, 12000, 8), sel('format', 'Video format', 'Short (30–60 s)', 'YouTube video (5–8 min)', 'Talking-head explainer', 'Faceless voiceover with visuals')],
    example: { content: 'Emergency fund basics: keep 6 months of expenses, park it in a sweep-in FD or liquid fund, do not invest it in stocks, refill it after you use it.', format: 'Short (30–60 s)' },
  },
  'podcast-show-notes': {
    action: 'Write show notes', resultTitle: 'Show notes', handoffField: 'transcript',
    fields: [text('title', 'Episode title', '', true), area('transcript', 'Transcript or rough notes', 'Paste the transcript or the main points with rough times', true, 15000, 8), text('guest', 'Guest name and role (optional)'), text('links', 'Links to mention (optional)')],
    example: { title: 'Building a D2C brand on ₹5 lakh', transcript: '00:00 intro. 02:10 guest started with pickles from her mother’s recipe. 09:30 first 100 orders from Instagram. 18:00 why she left marketplaces. 27:45 hiring first employee. 35:00 advice for new founders.', guest: 'Neha Kulkarni, founder of Achaar Co.' },
  },
  // ───────────── SEO & marketing
  'seo-meta-description-generator': {
    action: 'Write meta tags', resultTitle: 'Titles and meta descriptions', handoffField: 'page',
    fields: [area('page', 'What is the page about?', 'Paste the page text or describe it', true, 6000, 5), text('keyword', 'Main keyword', 'e.g. home loan EMI calculator', true), text('brand', 'Brand name (optional)')],
    example: { page: 'A free calculator that shows monthly EMI, total interest and a month-by-month schedule for home, car and personal loans, with prepayment options.', keyword: 'EMI calculator', brand: 'TomatoAI' },
  },
  'keyword-ideas-generator': {
    action: 'Find keyword ideas', resultTitle: 'Keyword ideas', handoffField: 'seed',
    fields: [text('seed', 'Topic or seed keyword', 'e.g. interior designer in Pune', true), text('audience', 'Who are your customers? (optional)'), sel('goal', 'Goal', 'Blog traffic', 'Local customers', 'Product sales', 'YouTube videos')],
    example: { seed: 'interior designer in Pune', audience: 'Homeowners with 2 and 3 BHK flats', goal: 'Local customers' },
  },
  'blog-outline-generator': {
    action: 'Create outline', resultTitle: 'Blog outline', handoffField: 'notes',
    fields: [text('topic', 'Blog topic or keyword', '', true), text('audience', 'Audience (optional)'), area('notes', 'Points or angle (optional)', '', false, 2000, 3), sel('length', 'Target length', '1,000 words', '1,500 words', '2,500 words')],
    example: { topic: 'How to file ITR for freelancers in India', audience: 'Freelance designers and developers', length: '1,500 words' },
  },
  'faq-generator': {
    action: 'Generate FAQs', resultTitle: 'FAQs', handoffField: 'about',
    fields: [area('about', 'Product, service or page content', '', true, 6000, 5), sel('count', 'How many', '6', '10', '15'), sel('format', 'Format', 'Plain Q&A', 'Q&A + FAQ schema JSON-LD')],
    example: { about: 'Weekend pottery classes in Bengaluru for beginners. 2-hour sessions, all materials included, ₹1,800 per class, pieces are fired and ready to collect in 2 weeks. Ages 12+.', count: '6', format: 'Plain Q&A' },
  },
  'landing-page-copy': {
    action: 'Write landing page', resultTitle: 'Landing page copy', handoffField: 'details',
    fields: [text('product', 'Product or service', '', true), area('details', 'Features, price, proof, offer', '', true, 4000, 5), text('audience', 'Target customer'), sel('goal', 'Goal of the page', 'Sign-ups', 'Sales', 'Book a call', 'Download', 'Waitlist'), tone('Clear', 'Bold', 'Friendly', 'Premium')],
    example: { product: 'GymBuddy app for home workouts', details: '15-minute workouts, no equipment, Hindi and English trainers, ₹99/month, 7-day free trial, 50,000 users', audience: 'Busy working professionals', goal: 'Sign-ups', tone: 'Bold' },
  },
  'facebook-ad-copy': {
    action: 'Write ads', resultTitle: 'Facebook & Instagram ads', handoffField: 'offer',
    fields: [text('product', 'Product or service', '', true), area('offer', 'Offer and key benefits', '', true, 2000, 4), text('audience', 'Target audience'), sel('goal', 'Campaign goal', 'Sales', 'Leads', 'Traffic', 'App installs', 'Store visits')],
    example: { product: 'Handmade cotton kurtis', offer: 'Festive sale 30% off, free shipping above ₹999, sizes XS to 3XL, easy 7-day returns', audience: 'Women 25–45 in tier 1 and 2 cities', goal: 'Sales' },
  },
  'google-ads-copy': {
    action: 'Write ads', resultTitle: 'Google Search ads', handoffField: 'offer',
    fields: [text('product', 'Product or service', '', true), text('keyword', 'Main keyword', '', true), area('offer', 'Benefits, offer, proof', '', true, 2000, 4), text('url', 'Final URL domain (optional)', 'example.com')],
    example: { product: 'AC repair and service', keyword: 'AC repair near me', offer: 'Same-day visit, ₹399 inspection, 90-day service warranty, trained technicians, all brands', url: 'coolfix.in' },
  },
  'email-subject-line-generator': {
    action: 'Write subject lines', resultTitle: 'Subject lines', handoffField: 'email',
    fields: [area('email', 'What is the email about?', 'Paste the email or describe it', true, 4000, 4), sel('type', 'Email type', 'Newsletter', 'Sale / promotion', 'Cold outreach', 'Product launch', 'Event invite', 'Follow-up')],
    example: { email: 'Diwali sale: 40% off all candles and diyas, ends Sunday, free gift wrap', type: 'Sale / promotion' },
  },
  // ───────────── Business
  'brand-story-writer': {
    action: 'Write brand story', resultTitle: 'Brand story', handoffField: 'facts',
    fields: [text('brand', 'Brand name', '', true), area('facts', 'How it started, why, what you believe', '', true, 3000, 5), sel('use', 'Where will you use it?', 'About page', 'Instagram bio + post', 'Pitch deck slide', 'Packaging'), tone('Warm', 'Bold', 'Premium', 'Playful')],
    example: { brand: 'Achaar Co.', facts: 'Started in 2022 by Neha from her grandmother’s recipes in Nashik. Small batches, cold-pressed oil, no preservatives. Women from the village make every jar.', use: 'About page', tone: 'Warm' },
  },
  'testimonial-request-email': {
    action: 'Write request', resultTitle: 'Testimonial request', handoffField: 'context',
    fields: [text('customer', 'Customer name', '', true), area('context', 'What did you do for them?', '', true, 1500, 3), sel('channel', 'Send by', 'Email', 'WhatsApp', 'LinkedIn message'), text('link', 'Review link (optional)', 'Google review link')],
    example: { customer: 'Priya', context: 'We redesigned her bakery website and set up online orders last month', channel: 'WhatsApp', link: 'https://g.page/r/...' },
  },
  'cold-email-generator': {
    action: 'Write cold email', resultTitle: 'Cold email', handoffField: 'offer',
    fields: [text('prospect', 'Who are you writing to?', 'e.g. HR heads at IT companies', true), area('offer', 'What do you offer and why it matters to them', '', true, 2000, 4), text('proof', 'Proof (optional)', 'Client names, results, numbers'), sel('cta', 'Ask for', 'A 15-minute call', 'A reply', 'A demo', 'A free sample')],
    example: { prospect: 'Owners of restaurants in Pune', offer: 'We shoot menu photos and short reels that increase Zomato and Swiggy orders', proof: '22 restaurants, average 30% more orders in 2 months', cta: 'A free sample' },
  },
  'elevator-pitch-generator': {
    action: 'Write pitch', resultTitle: 'Elevator pitch', handoffField: 'about',
    fields: [area('about', 'Your business, product or yourself', '', true, 2000, 4), sel('for', 'For', 'Investors', 'Customers', 'Networking event', 'Job interview'), sel('length', 'Length', '30 seconds', '60 seconds')],
    example: { about: 'App that lets housing societies collect maintenance via UPI and track expenses. 120 societies in Pune, growing 20% a month.', for: 'Investors', length: '30 seconds' },
  },
  'buyer-persona-generator': {
    action: 'Create personas', resultTitle: 'Buyer personas', handoffField: 'business',
    fields: [area('business', 'Your product or service', '', true, 2000, 4), text('market', 'Market (optional)', 'e.g. tier 2 cities, B2B SaaS'), sel('count', 'Personas', '2', '3')],
    example: { business: 'Online spoken English course with live classes on weekends, ₹2,999 for 3 months', market: 'Tier 2 and 3 cities in India', count: '3' },
  },
  'swot-analysis-generator': {
    action: 'Run SWOT', resultTitle: 'SWOT analysis', handoffField: 'details',
    fields: [text('business', 'Business or idea', '', true), area('details', 'Details: market, competitors, strengths you know of', '', false, 3000, 5)],
    example: { business: 'A cloud kitchen selling healthy South Indian breakfast in Hyderabad', details: 'Two founders, one chef, ₹6 lakh budget, Swiggy and Zomato only, competitors are big breakfast chains and local darshinis' },
  },
  'podcast-name-generator': {
    action: 'Suggest names', resultTitle: 'Podcast names', handoffField: 'about',
    fields: [area('about', 'What is the podcast about?', '', true, 1000, 3), text('host', 'Host name (optional)'), sel('style', 'Style', 'Mixed', 'Catchy', 'Professional', 'Hindi / Hinglish', 'Pun')],
    example: { about: 'Conversations with first-generation founders from small towns', host: 'Ritu', style: 'Mixed' },
  },
  'domain-name-generator': {
    action: 'Suggest domains', resultTitle: 'Domain ideas', handoffField: 'about',
    fields: [area('about', 'Business or website idea', '', true, 1000, 3), text('words', 'Words to include (optional)'), sel('ext', 'Extensions', '.com and .in', '.com only', '.in and .co.in', 'Tech (.ai .io .app .dev)')],
    example: { about: 'Online store for handmade brass home decor from Moradabad', words: 'brass', ext: '.com and .in' },
  },
  'slogan-generator': {
    action: 'Write slogans', resultTitle: 'Slogans', handoffField: 'about',
    fields: [text('brand', 'Brand name', '', true), area('about', 'What do you sell and what makes it different?', '', true, 1000, 3), tone('Catchy', 'Premium', 'Fun', 'Trustworthy', 'Desi')],
    example: { brand: 'Chai Point Cafe', about: 'Fresh kadak chai and snacks near offices, ready in 3 minutes', tone: 'Desi' },
  },
  'product-description-generator': {
    action: 'Write description', resultTitle: 'Product description', handoffField: 'details',
    fields: [text('product', 'Product name', '', true), area('details', 'Features, materials, size, use', '', true, 3000, 5), sel('platform', 'For', 'Amazon / Flipkart listing', 'Own website / Shopify', 'Meesho / Instagram shop', 'Catalogue'), text('audience', 'Who buys it? (optional)')],
    example: { product: 'Copper water bottle 1 litre', details: 'Pure copper, leak-proof cap, hammered finish, 1 L, hand wash only, Ayurveda benefits of storing water overnight', platform: 'Amazon / Flipkart listing', audience: 'Health-conscious families' },
  },
  'meeting-agenda-generator': {
    action: 'Create agenda', resultTitle: 'Meeting agenda', handoffField: 'topics',
    fields: [text('title', 'Meeting purpose', '', true), area('topics', 'Topics to cover', '', true, 2000, 4), sel('duration', 'Duration', '15 minutes', '30 minutes', '45 minutes', '60 minutes', '90 minutes'), text('people', 'Attendees (optional)')],
    example: { title: 'Q1 marketing planning', topics: 'Review Q4 results, budget for Q1, Holi campaign ideas, new hire onboarding', duration: '45 minutes', people: 'Marketing team of 5 and the founder' },
  },
  'press-release-generator': {
    action: 'Write press release', resultTitle: 'Press release', handoffField: 'facts',
    fields: [text('headline', 'News in one line', '', true), area('facts', 'Facts: who, what, when, where, numbers, quote', '', true, 4000, 6), text('company', 'Company boilerplate facts (optional)'), text('contact', 'Media contact (optional)')],
    example: { headline: 'Pune startup GreenRide launches electric bike rentals in 5 cities', facts: 'Launch on 1 March 2027, 2,000 e-bikes, ₹49 per hour, available in Pune, Bengaluru, Hyderabad, Chennai, Ahmedabad. Quote from CEO Arjun Nair on cleaner commutes.', company: 'GreenRide was founded in 2024 and has 120,000 riders', contact: 'press@greenride.in' },
  },
  'privacy-policy-generator': {
    action: 'Draft policy', resultTitle: 'Privacy policy (draft)', handoffField: 'data',
    fields: [text('business', 'Business / website name', '', true), text('site', 'Website or app URL', '', true), area('data', 'What data do you collect and why?', 'e.g. name, phone and address for delivery; Google Analytics; Razorpay payments', true, 3000, 4), text('contact', 'Contact email for privacy questions', '', true), sel('type', 'Type', 'Website', 'Mobile app', 'Online store', 'SaaS')],
    example: { business: 'Achaar Co.', site: 'https://achaarco.in', data: 'Name, phone, email and address to deliver orders; payments through Razorpay; Google Analytics for visits; WhatsApp updates if customers opt in', contact: 'hello@achaarco.in', type: 'Online store' },
  },
  'terms-and-conditions-generator': {
    action: 'Draft terms', resultTitle: 'Terms and conditions (draft)', handoffField: 'details',
    fields: [text('business', 'Business / website name', '', true), text('site', 'Website or app URL', '', true), area('details', 'What you offer, payments, refunds, cancellations', '', true, 3000, 4), text('city', 'City for jurisdiction', 'e.g. Pune, Maharashtra', true), sel('type', 'Type', 'Website', 'Online store', 'SaaS / subscription', 'Services', 'Mobile app')],
    example: { business: 'GymBuddy', site: 'https://gymbuddy.app', details: 'Home workout subscription ₹99/month, 7-day free trial, cancel anytime, no refunds for partial months', city: 'Bengaluru, Karnataka', type: 'SaaS / subscription' },
  },
  'review-response-generator': {
    action: 'Write reply', resultTitle: 'Review reply', handoffField: 'review',
    fields: [area('review', 'The customer review', '', true, 3000, 4), sel('rating', 'Rating', '1 star', '2 stars', '3 stars', '4 stars', '5 stars'), text('business', 'Your business name', '', true), text('fix', 'What will you do about it? (optional)')],
    example: { review: 'Food was tasty but delivery took 70 minutes and the dal had spilled. Disappointed.', rating: '2 stars', business: 'Spice Route Kitchen', fix: 'Sealed containers from this week, refund for the dal' },
  },
  // ───────────── Career
  'job-description-generator': {
    action: 'Write job description', resultTitle: 'Job description', handoffField: 'details',
    fields: [text('role', 'Job title', '', true), text('company', 'Company', '', true), area('details', 'Responsibilities, must-have skills, location, salary range', '', true, 3000, 5), sel('type', 'Type', 'Full-time', 'Part-time', 'Internship', 'Contract', 'Remote')],
    example: { role: 'Junior Digital Marketer', company: 'Bright Labs', details: 'Run Meta and Google ads for 6 clients, write captions, monthly reports. 1–2 years experience, Canva, Meta Ads Manager. Pune office, ₹3.5–5 LPA.', type: 'Full-time' },
  },
  'interview-questions-generator': {
    action: 'Get questions', resultTitle: 'Interview questions', handoffField: 'jd',
    fields: [text('role', 'Role', '', true), area('jd', 'Job description or key skills (optional)', '', false, 4000, 4), sel('level', 'Level', 'Fresher', '1–3 years', '3–7 years', 'Senior / lead'), sel('side', 'I am the', 'Candidate (with sample answers)', 'Interviewer (with what to listen for)')],
    example: { role: 'Data Analyst', jd: 'SQL, Excel, Power BI, stakeholder reporting', level: '1–3 years', side: 'Candidate (with sample answers)' },
  },
  'linkedin-summary-generator': {
    action: 'Write summary', resultTitle: 'LinkedIn About section', handoffField: 'background',
    fields: [text('role', 'Current role or target role', '', true), area('background', 'Experience, achievements, skills, what you want next', '', true, 3000, 5), tone('Professional', 'Warm', 'Confident', 'Story-led')],
    example: { role: 'Product Designer', background: '5 years designing fintech apps, led redesign of a UPI app used by 2M people, mentor at ADPList, want to move into design leadership', tone: 'Story-led' },
  },
  'resignation-letter-generator': {
    action: 'Write letter', resultTitle: 'Resignation letter', handoffField: 'reason',
    fields: [text('manager', 'Manager’s name', '', true), text('role', 'Your role and company', '', true), text('lastDay', 'Last working day or notice period', 'e.g. 30 days notice, last day 15 March', true), area('reason', 'Reason (optional; can stay private)', '', false, 1000, 2), tone('Grateful', 'Neutral', 'Brief')],
    example: { manager: 'Rohit Sharma', role: 'Senior Analyst at Bright Labs', lastDay: '60 days notice, last day 14 February', reason: 'Moving to a product role closer to my family in Pune', tone: 'Grateful' },
  },
  'linkedin-headline-generator': {
    action: 'Write headlines', resultTitle: 'LinkedIn headlines', handoffField: 'about',
    fields: [text('role', 'Role', '', true), area('about', 'Skills, achievements, who you help', '', true, 1500, 3), sel('goal', 'Goal', 'Get hired', 'Get clients', 'Build authority')],
    example: { role: 'Full-stack developer', about: 'React, Node, 4 years, built payment flows for 3 startups, open to remote roles', goal: 'Get hired' },
  },
  // ───────────── Learn
  'quiz-generator': {
    action: 'Create quiz', resultTitle: 'Quiz', handoffField: 'material',
    fields: [text('topic', 'Topic', '', true), area('material', 'Study material to base it on (optional)', '', false, 8000, 5), sel('type', 'Question type', 'Multiple choice', 'True / false', 'Short answer', 'Mixed'), sel('count', 'Questions', '5', '10', '15', '20'), sel('level', 'Difficulty', 'Easy', 'Medium', 'Hard')],
    example: { topic: 'Photosynthesis (class 10)', type: 'Multiple choice', count: '5', level: 'Medium' },
  },
  'course-outline-generator': {
    action: 'Create outline', resultTitle: 'Course outline', handoffField: 'audience',
    fields: [text('topic', 'Course topic', '', true), text('audience', 'Who is it for?', ''), sel('length', 'Length', '1 day workshop', '4 weeks', '8 weeks', '12 weeks', 'Self-paced (10 modules)'), sel('format', 'Format', 'Online video course', 'Live cohort', 'Classroom', 'Corporate training')],
    example: { topic: 'Excel for working professionals', audience: 'Office staff who know basic formulas', length: '4 weeks', format: 'Live cohort' },
  },
  'explain-like-im-5': {
    action: 'Explain simply', resultTitle: 'Simple explanation', handoffField: 'topic',
    fields: [area('topic', 'What should be explained?', 'e.g. How does UPI work? What is inflation?', true, 2000, 3), sel('level', 'Explain for', 'A 5-year-old', 'A 12-year-old', 'A smart adult new to it')],
    example: { topic: 'How does UPI send money in 2 seconds?', level: 'A 12-year-old' },
  },
  // ───────────── Developer
  'code-generator': {
    action: 'Write code', resultTitle: 'Code', handoffField: 'task',
    fields: [area('task', 'What should the code do?', 'e.g. Python function to read a CSV and email a summary', true, 4000, 5), sel('lang', 'Language', 'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'PHP', 'SQL', 'Bash', 'Excel formula', 'Google Apps Script', 'HTML/CSS'), area('context', 'Existing code or constraints (optional)', '', false, 6000, 4)],
    example: { task: 'A function that validates an Indian mobile number and returns it in +91XXXXXXXXXX format', lang: 'JavaScript' },
  },
  // ───────────── Fun & wishes
  'birthday-wish-generator': {
    action: 'Write wishes', resultTitle: 'Birthday wishes', handoffField: 'details',
    fields: [text('name', 'Name', '', true), sel('relation', 'They are my', 'Friend', 'Best friend', 'Mother', 'Father', 'Sister', 'Brother', 'Partner', 'Wife', 'Husband', 'Colleague', 'Boss', 'Child', 'Grandparent', 'Teacher'), area('details', 'Memories, inside jokes, what you love about them (optional)', '', false, 1500, 3), tone('Heartfelt', 'Funny', 'Short and sweet', 'Poetic', 'Shayari style')],
    example: { name: 'Riya', relation: 'Best friend', details: 'Friends since class 6, she still steals my fries, just got her first job in Bengaluru', tone: 'Funny' },
  },
  'wedding-speech-writer': {
    action: 'Write speech', resultTitle: 'Wedding speech', handoffField: 'stories',
    fields: [text('couple', 'Couple’s names', 'e.g. Ananya and Karan', true), sel('role', 'I am the', 'Best friend', 'Brother', 'Sister', 'Father', 'Mother', 'Groom', 'Bride', 'Relative', 'Colleague'), area('stories', 'Stories and details about them', '', true, 3000, 5), sel('length', 'Length', '2 minutes', '3–4 minutes', '5 minutes'), tone('Emotional', 'Funny', 'Funny + emotional', 'Formal')],
    example: { couple: 'Ananya and Karan', role: 'Best friend', stories: 'Met Ananya in college hostel, she met Karan at a hackathon where he fixed her laptop, he proposed at Marine Drive in the rain', length: '3–4 minutes', tone: 'Funny + emotional' },
  },
  'thank-you-note-writer': {
    action: 'Write note', resultTitle: 'Thank-you note', handoffField: 'reason',
    fields: [text('to', 'To whom?', '', true), area('reason', 'What are you thanking them for?', '', true, 1500, 3), sel('format', 'Format', 'Card', 'Email', 'WhatsApp', 'LinkedIn'), tone('Warm', 'Formal', 'Short')],
    example: { to: 'Mrs. Iyer, my class teacher', reason: 'She helped me prepare for boards and believed in me when I failed my pre-boards', format: 'Card', tone: 'Warm' },
  },
  'poem-generator': {
    action: 'Write poem', resultTitle: 'Your poem', handoffField: 'topic',
    fields: [area('topic', 'What is the poem about?', '', true, 1500, 3), sel('style', 'Style', 'Rhyming', 'Free verse', 'Haiku', 'Hindi kavita', 'Shayari', 'Limerick', 'Sonnet'), sel('mood', 'Mood', 'Happy', 'Romantic', 'Inspiring', 'Nostalgic', 'Sad', 'Funny')],
    example: { topic: 'The first rain of monsoon in a busy city', style: 'Rhyming', mood: 'Nostalgic' },
  },
  'story-generator': {
    action: 'Write story', resultTitle: 'Your story', handoffField: 'idea',
    fields: [area('idea', 'Story idea, characters or setting', '', true, 2000, 4), sel('genre', 'Genre', 'Kids bedtime story', 'Adventure', 'Mystery', 'Funny', 'Moral story', 'Sci-fi', 'Romance', 'Horror (mild)'), sel('length', 'Length', 'Short (300 words)', 'Medium (700 words)', 'Long (1,200 words)')],
    example: { idea: 'A shy elephant in a Kerala village who is scared of water', genre: 'Kids bedtime story', length: 'Short (300 words)' },
  },
});
