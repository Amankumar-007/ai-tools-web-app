import type { DailyTool } from './registry';

/**
 * The December 2026 batch: 20 tools people search for every day (speed test, IP, tax and salary, JSON, timers...).
 * Same shape as every other tool; the registry merges them in and gives them a "New" badge.
 */

const PRIVATE = ['Runs in your browser', 'No sign-in, no limits'];
const AI_EDGE = ['12 languages incl. Hinglish', 'One-click refine', 'History stays on your device'];

export const EXTRA_TOOLS: Array<Omit<DailyTool, 'color'>> = [
  // ───────────────────────── Money
  {
    slug: 'income-tax-calculator', name: 'Income Tax Calculator', tagline: 'New vs old regime for FY 2026-27, slab by slab.', category: 'Money', kind: 'local', icon: 'IndianRupee',
    promise: 'FY 2026-27, New vs Old Regime',
    description: 'Calculate income tax for FY 2026-27 (AY 2027-28) under the new and old regimes side by side, with 87A rebate, surcharge and cess. See which regime saves you more.',
    keywords: ['income tax calculator', 'income tax calculator FY 2026-27', 'new vs old tax regime', 'tax calculator India', 'salary tax calculator', 'AY 2027-28 tax calculator', '87A rebate 12 lakh'],
    edge: [...PRIVATE, 'Both regimes side by side', 'Slab-by-slab breakdown', 'Shareable link'],
    intro: [
      'Enter your salary and any other income, add the deductions you claim, and see your tax under both regimes at once, with the regime that costs less highlighted. Every step is shown: standard deduction, deductions, taxable income, tax on each slab, the section 87A rebate, surcharge and the 4% cess.',
      'It uses the FY 2026-27 rules (unchanged by Budget 2026): in the new regime there is no tax up to ₹12 lakh of taxable income (₹12.75 lakh of salary after the ₹75,000 standard deduction), with marginal relief just above it. The old regime keeps 80C, 80D, HRA and home-loan interest. It is an estimate for resident individuals: check with a CA before filing.',
    ],
    steps: [
      { title: 'Enter your income', text: 'Gross salary (with bonus) and other income such as FD interest.' },
      { title: 'Add old-regime deductions', text: '80C, 80D, NPS, home-loan interest and HRA. They only count in the old regime.' },
      { title: 'Compare', text: 'See both totals, the saving and the slab-by-slab maths. Copy a link to share the exact numbers.' },
    ],
    faqs: [
      { question: 'Is income up to ₹12 lakh tax-free in FY 2026-27?', answer: 'In the new regime, yes for most salaried people: taxable income up to ₹12 lakh gets a full rebate under section 87A, and salaried people also get a ₹75,000 standard deduction, so a salary up to ₹12.75 lakh pays no tax. Special-rate income such as capital gains does not get this rebate.' },
      { question: 'Which regime is better for me?', answer: 'It depends on your deductions. The old regime usually wins only if you claim large deductions (full 80C, health insurance, home-loan interest and HRA together). The calculator works out both so you can see the difference in rupees.' },
      { question: 'What are the new regime slabs for FY 2026-27?', answer: 'Nil up to ₹4 lakh, 5% from ₹4 to 8 lakh, 10% from ₹8 to 12 lakh, 15% from ₹12 to 16 lakh, 20% from ₹16 to 20 lakh, 25% from ₹20 to 24 lakh and 30% above ₹24 lakh, plus 4% cess.' },
      { question: 'Does it include capital gains?', answer: 'No. Capital gains, lottery winnings and other special-rate income are taxed separately and are not part of this calculation.' },
    ],
  },
  {
    slug: 'salary-calculator', name: 'CTC to In-hand Salary Calculator', tagline: 'What actually reaches your bank from your CTC.', category: 'Money', kind: 'local', icon: 'Wallet',
    promise: 'Take-Home Pay, FY 2026-27',
    description: 'Convert CTC to monthly in-hand salary: PF, gratuity, variable pay, professional tax and income tax (new or old regime, FY 2026-27). Free take-home salary calculator for India.',
    keywords: ['CTC to in hand calculator', 'in hand salary calculator', 'take home salary calculator India', 'salary calculator', 'CTC calculator', 'monthly salary from CTC', 'net salary calculator'],
    edge: [...PRIVATE, 'PF ceiling handled', 'Bonus months shown separately', 'Where every rupee goes'],
    intro: [
      'A CTC of ₹12 lakh does not mean ₹1 lakh a month. Your CTC includes the employer\'s PF and gratuity, which you do not receive monthly, and often a variable bonus. Then your own PF, professional tax and income tax come off. This calculator walks through each step and shows your monthly in-hand pay and your yearly take-home.',
      'Set basic pay as a share of CTC, choose how your company pays PF (capped at ₹1,800 a month or 12% of full basic), the variable share, your state\'s professional tax and your tax regime. Taxes use FY 2026-27 rates.',
    ],
    steps: [
      { title: 'Enter your CTC', text: 'The yearly figure from your offer letter.' },
      { title: 'Match your offer letter', text: 'Basic share, PF style, bonus share and whether gratuity is inside CTC.' },
      { title: 'Read your in-hand pay', text: 'Monthly in-hand, the average month with bonus, and a full breakdown you can share.' },
    ],
    faqs: [
      { question: 'Why is my in-hand salary so much lower than CTC / 12?', answer: 'Because CTC counts money you do not get each month: employer PF, gratuity (paid when you leave after 5 years) and variable bonus. Your own PF, professional tax and income tax are also deducted.' },
      { question: 'What is the PF wage ceiling?', answer: 'PF is compulsory on basic pay up to ₹15,000 a month. Many companies cap contributions at 12% of that, ₹1,800 a month from each side; others contribute 12% of the full basic. Choose the one in your offer letter.' },
      { question: 'Is this exactly what my payslip will show?', answer: 'It is a close estimate. Payslips also vary with allowances, meal cards, insurance premiums and how the company spreads tax across the year.' },
    ],
  },
  {
    slug: 'fd-rd-calculator', name: 'FD & RD Calculator', tagline: 'Fixed and recurring deposit maturity, the way banks calculate it.', category: 'Money', kind: 'local', icon: 'PiggyBank',
    description: 'Calculate FD and RD maturity amount and interest with quarterly compounding, senior citizen rates and TDS. Year-by-year FD balance. Free fixed deposit calculator.',
    keywords: ['FD calculator', 'RD calculator', 'fixed deposit calculator', 'recurring deposit calculator', 'FD maturity calculator', 'FD interest calculator', 'senior citizen FD calculator'],
    edge: [...PRIVATE, 'FD and RD in one', 'TDS estimate', 'Monthly payout option'],
    intro: [
      'Enter the deposit, the bank\'s rate and the tenure to see the maturity amount and interest. Fixed deposits use quarterly compounding by default, as most Indian banks do; you can switch to monthly, half-yearly or yearly. Recurring deposits compound each monthly instalment quarterly for the months it stays in, the same method banks publish.',
      'Tick senior citizen to add the usual 0.5% extra, and see whether the bank will deduct TDS (10% when interest at one bank crosses ₹50,000 a year, or ₹1 lakh for seniors). For regular income, it also shows the monthly or quarterly payout of a non-cumulative FD.',
    ],
    steps: [
      { title: 'Pick FD or RD', text: 'A one-time deposit, or a fixed amount every month.' },
      { title: 'Enter amount, rate and tenure', text: 'Use the rate your bank quotes for that exact tenure.' },
      { title: 'See the maturity', text: 'Maturity, interest, effective yield and a yearly table. Share the link.' },
    ],
    faqs: [
      { question: 'How do banks calculate FD interest?', answer: 'For cumulative FDs, most banks compound quarterly: maturity = P × (1 + r/400)^(4 × years). On ₹1 lakh at 7% for 5 years that gives about ₹1,41,478.' },
      { question: 'Is FD interest taxable?', answer: 'Yes. It is added to your income and taxed at your slab rate every year, even if you only receive it at maturity. TDS is just an advance deduction.' },
      { question: 'How can I avoid TDS on FD interest?', answer: 'If your total income is below the taxable limit, submit Form 15G (or 15H if you are 60 or older) to the bank at the start of each financial year.' },
    ],
  },

  // ───────────────────────── Web & Developer
  {
    slug: 'internet-speed-test', name: 'Internet Speed Test', tagline: 'Check download, upload, ping and jitter in about 30 seconds.', category: 'Web & Developer', kind: 'online', icon: 'Gauge',
    privacy: "Test data travels between your browser and Cloudflare's speed-test servers only. Nothing is sent to TomatoAi or stored.",
    description: 'Free internet speed test: measure your download and upload speed in Mbps, ping and jitter. No app, no ads, results you can share on WhatsApp with your broadband provider.',
    keywords: ['internet speed test', 'wifi speed test', 'broadband speed test', 'speed test', 'check internet speed', 'Jio fiber speed test', 'Airtel speed test', 'ping test'],
    edge: ['No app, no ads', 'Ping, jitter, download, upload', 'Share results on WhatsApp'],
    intro: [
      'Press start and the test measures four things: ping (how quickly your connection responds), jitter (how steady that is), download speed and upload speed. It downloads and uploads test files of growing size from Cloudflare\'s global network and reports a sustained speed, not a lucky peak.',
      'Use it to check whether you are getting the plan you pay for, to compare Wi-Fi in different rooms, or to send proof to your broadband provider. For the most accurate number, pause downloads and video calls on other devices first.',
    ],
    steps: [
      { title: 'Close heavy apps', text: 'Pause downloads, streaming and video calls on your network.' },
      { title: 'Press Start', text: 'Ping is tested first, then download, then upload. It takes about 30 seconds.' },
      { title: 'Read and share', text: 'Compare with your plan speed and share the result on WhatsApp if you need to complain.' },
    ],
    faqs: [
      { question: 'What is a good internet speed?', answer: 'For one person browsing and HD video, 10 to 25 Mbps is enough. For a family streaming 4K, gaming and working from home, 100 Mbps or more is comfortable. Ping under 30 ms feels instant; under 60 ms is fine for most games.' },
      { question: 'Why is my speed lower than my plan?', answer: 'Wi-Fi loses speed through walls and on the 2.4 GHz band, older phones cannot reach high speeds, and other devices share the line. Test with a cable or near the router on 5 GHz to see what your plan really delivers.' },
      { question: 'Where are the test servers?', answer: 'The test uses Cloudflare\'s network, which has servers in many Indian cities. The result shows the location that served you.' },
    ],
  },
  {
    slug: 'what-is-my-ip', name: 'What Is My IP', tagline: 'Your public IP address, location and browser details.', category: 'Web & Developer', kind: 'online', icon: 'Globe',
    privacy: 'Your IP address and approximate location are read from your own visit to show them back to you. They are not stored.',
    description: 'See your public IP address (IPv4 or IPv6), approximate location, time zone and browser details instantly. Check whether your VPN is working. Nothing is stored.',
    keywords: ['what is my ip', 'my ip address', 'check ip address', 'my public ip', 'ip location', 'what is my ip address India', 'check vpn'],
    edge: ['Instant, no ads', 'VPN check', 'Nothing stored'],
    intro: [
      'Your public IP address is the address websites see when you visit them. This page shows it straight away, whether it is IPv4 or IPv6, the rough location and time zone linked to it, and details about your browser and device such as screen size and language.',
      'If the IP time zone does not match your device\'s time zone, a VPN or proxy is probably active, which makes this a quick way to check that a VPN works. The location is only a city-level guess, often your provider\'s hub, never your street address.',
    ],
    steps: [
      { title: 'Open the page', text: 'Your IP appears at the top within a second.' },
      { title: 'Copy it if you need it', text: 'For example to give to IT support or to whitelist in a service.' },
      { title: 'Check your VPN', text: 'Turn the VPN on, press Check again, and see if the IP and location change.' },
    ],
    faqs: [
      { question: 'Can someone find my home from my IP address?', answer: 'Not from the IP alone. It points to your internet provider and a rough city. Only your provider knows which customer used an address, and it shares that only with legal authorities.' },
      { question: 'Why does my IP keep changing?', answer: 'Most home broadband and all mobile data connections get a dynamic IP that changes from time to time. A fixed (static) IP is a paid add-on from most providers.' },
      { question: 'What is the difference between IPv4 and IPv6?', answer: 'IPv4 addresses look like 203.0.113.5 and are running out; IPv6 addresses are longer, like 2401:4900::1, and are now common on Jio and Airtel mobile networks.' },
    ],
  },
  {
    slug: 'json-formatter', name: 'JSON Formatter & Validator', tagline: 'Pretty-print, minify and validate JSON with exact error lines.', category: 'Web & Developer', kind: 'local', icon: 'Braces',
    description: 'Format, beautify, minify and validate JSON online. Shows the exact line and column of any error, sorts keys and downloads the result. Private: your JSON never leaves the browser.',
    keywords: ['json formatter', 'json validator', 'json beautifier', 'json pretty print', 'format json online', 'json minify', 'json lint'],
    edge: [...PRIVATE, 'Line and column of errors', 'Sort keys, minify, download'],
    intro: [
      'Paste JSON and get it neatly indented, or squeezed onto one line, as you type. If it is invalid, the tool tells you the exact line and column of the problem, such as a trailing comma or a missing quote, so you can fix it in seconds.',
      'Choose two spaces, four spaces or tabs, sort keys alphabetically to compare two objects, and copy or download the result. It also counts objects, arrays, keys and nesting depth. Because it runs entirely in your browser, it is safe for API responses with tokens or customer data.',
    ],
    steps: [
      { title: 'Paste your JSON', text: 'From an API response, a config file or a log.' },
      { title: 'Pick a format', text: 'Pretty with 2 or 4 spaces or tabs, or minified, and optionally sorted keys.' },
      { title: 'Fix and copy', text: 'Fix any error at the line shown, then copy or download the result.' },
    ],
    faqs: [
      { question: 'Is my JSON uploaded anywhere?', answer: 'No. Formatting and validation happen in your browser, so API keys and personal data stay on your device.' },
      { question: 'Why does valid JavaScript fail as JSON?', answer: 'JSON is stricter: keys and strings need double quotes, trailing commas and comments are not allowed, and values like undefined or functions do not exist.' },
      { question: 'Can it handle large files?', answer: 'Yes, up to about 2 MB of text pasted at once, which covers almost all API responses and config files.' },
    ],
  },
  {
    slug: 'base64-encoder-decoder', name: 'Base64 & URL Encoder / Decoder', tagline: 'Encode or decode Base64 and URLs, or turn a file into Base64.', category: 'Web & Developer', kind: 'local', icon: 'Binary',
    description: 'Encode and decode Base64 (standard and URL-safe) and URL percent-encoding, with full Unicode support. Convert images and files to Base64 data URLs. Runs in your browser.',
    keywords: ['base64 encode', 'base64 decode', 'base64 encoder decoder', 'url encode', 'url decode', 'image to base64', 'base64 to text'],
    edge: [...PRIVATE, 'Unicode safe (Hindi, emoji, ₹)', 'File to data URL'],
    intro: [
      'Three converters on one page. Base64 turns text into a safe set of letters and back, handy for tokens, email attachments and APIs; the URL-safe variant swaps + and / for - and _. URL encoding converts spaces and symbols into %20-style codes for query strings. File to Base64 makes a data URL you can paste into HTML or CSS.',
      'Text is handled as UTF-8, so Hindi, emoji and the rupee sign survive the round trip, unlike many older tools. If Base64 holds a binary file instead of text, the tool offers it as a download. Everything runs locally in your browser.',
    ],
    steps: [
      { title: 'Choose the converter', text: 'Base64, URL encode, or File to Base64.' },
      { title: 'Pick encode or decode', text: 'Paste your text; the result appears as you type.' },
      { title: 'Copy or swap', text: 'Copy the result or press Swap to reverse it.' },
    ],
    faqs: [
      { question: 'Is Base64 encryption?', answer: 'No. Base64 is only an encoding: anyone can decode it. Never use it to hide passwords or secrets.' },
      { question: 'Why does decoded text look garbled in other tools?', answer: 'Many tools decode Base64 as Latin-1 instead of UTF-8, which breaks Hindi and emoji. This tool decodes as UTF-8.' },
      { question: 'When should I URL-encode text?', answer: 'Whenever you put text with spaces, &, ?, # or non-English characters into a link\'s query string, so the link does not break.' },
    ],
  },
  {
    slug: 'diff-checker', name: 'Diff Checker', tagline: 'Compare two texts and see every change, word by word.', category: 'Web & Developer', kind: 'local', icon: 'GitCompare',
    description: 'Compare two texts online and highlight added, removed and changed lines with word-level differences. Side-by-side or unified view, ignore case and spaces. Private and free.',
    keywords: ['diff checker', 'compare text', 'text compare online', 'find difference between two texts', 'compare two documents', 'code diff online'],
    edge: [...PRIVATE, 'Word-level highlights', 'Side by side or one column'],
    intro: [
      'Paste the original on the left and the changed version on the right to see exactly what is different. Added lines turn green, removed lines red, and changed lines show the precise words that were edited, so you can spot a changed number in a contract or a moved comma in code.',
      'Switch between side-by-side and one-column views, ignore differences in capital letters or extra spaces, and hide unchanged lines to focus on the edits. It uses the same comparison method as git and runs in your browser, so confidential drafts stay private.',
    ],
    steps: [
      { title: 'Paste both versions', text: 'Original text on the left, the new one on the right.' },
      { title: 'Choose options', text: 'Side by side or one column, ignore case or spaces, show only changes.' },
      { title: 'Review the changes', text: 'Counts of added, removed and changed lines sit above the highlighted comparison.' },
    ],
    faqs: [
      { question: 'Is my text safe?', answer: 'Yes. The comparison runs in your browser and nothing is uploaded, so it suits contracts, code and unpublished writing.' },
      { question: 'Can I compare Word or PDF files?', answer: 'Copy the text out of each file and paste it in. To compare formatting as well, use the compare feature in Word.' },
      { question: 'How big can the texts be?', answer: 'Up to 5,000 lines on each side, which covers most documents and source files.' },
    ],
  },

  // ───────────────────────── Media & Documents
  {
    slug: 'color-picker', name: 'Color Picker', tagline: 'Pick colours from screen or image, get HEX, RGB, HSL and palettes.', category: 'Media & Documents', kind: 'local', icon: 'Pipette',
    description: 'Free colour picker: pick from your screen or an image, convert HEX, RGB, HSL and CMYK, check WCAG contrast, and build tints, shades and colour harmonies.',
    keywords: ['color picker', 'colour picker', 'hex color picker', 'color picker from image', 'rgb to hex', 'color palette generator', 'contrast checker'],
    edge: [...PRIVATE, 'Pick from screen or image', 'WCAG contrast check'],
    intro: [
      'Choose a colour, type a code, use the eyedropper to pick any pixel on your screen (in Chrome and Edge), or upload an image to pick from it and pull out its main palette. You get the colour in HEX, RGB, HSL and CMYK, each one copy-ready.',
      'It also checks contrast against white and black text with WCAG ratings, so your buttons and posters stay readable, and builds tints, shades and harmonies (complementary, analogous, triadic) for a quick brand palette. Images are read in your browser and never uploaded.',
    ],
    steps: [
      { title: 'Pick a colour', text: 'Use the picker, type a code, use the eyedropper or upload an image.' },
      { title: 'Copy a format', text: 'HEX for web and Canva, RGB or HSL for CSS, CMYK as a starting point for print.' },
      { title: 'Build a palette', text: 'Use the tints, shades and harmonies, and check text contrast.' },
    ],
    faqs: [
      { question: 'Why is the eyedropper missing?', answer: 'Picking from anywhere on screen uses the EyeDropper feature that Chrome and Edge on computers support. On other browsers, upload a screenshot and pick from it instead.' },
      { question: 'Is the CMYK value exact for printing?', answer: 'It is a mathematical conversion. Real print colours depend on the printer and paper, so ask your printer for a proof for brand-critical work.' },
      { question: 'What contrast ratio do I need?', answer: 'WCAG asks for at least 4.5:1 for normal text and 3:1 for large text. AAA level is 7:1.' },
    ],
  },
  {
    slug: 'passport-photo-maker', name: 'Passport Size Photo Maker', tagline: 'Indian passport, PAN and visa photos, plus a print sheet.', category: 'Media & Documents', kind: 'local', icon: 'SquareUser',
    description: 'Make passport size photos online: India 35×45 mm, US 2×2 inch, PAN, visa and stamp sizes at 300 DPI. Download a single photo or a 4×6 print sheet. Free, nothing uploaded.',
    keywords: ['passport size photo maker', 'passport photo online', 'passport size photo', '35x45 photo', 'PAN card photo size', 'visa photo maker', '4x6 passport photo sheet'],
    edge: [...PRIVATE, '6 official sizes at 300 DPI', '4×6 and A4 print sheets'],
    intro: [
      'Upload a photo taken against a plain wall, then zoom and drag it inside the frame using the face guide. Pick the size: Indian passport and most Indian forms (35×45 mm), Indian visa, OCI and US passport (2×2 inch), PAN card (25×35 mm), stamp size, UK and Schengen, or Canada. Adjust brightness and the background fill colour.',
      'Download a single photo at 300 DPI for online forms, or a print sheet that fits many copies on a 4×6 inch photo paper or A4, with cutting lines. Get it printed at any photo shop for a few rupees. Your photo never leaves your device.',
    ],
    steps: [
      { title: 'Upload a clear photo', text: 'Face the camera, plain light background, even lighting, no glasses glare.' },
      { title: 'Choose size and position', text: 'Pick the document, then zoom and drag so your face fits the oval guide.' },
      { title: 'Download', text: 'A single JPG for online forms, or a 4×6 or A4 sheet to print.' },
    ],
    faqs: [
      { question: 'What is the passport photo size in India?', answer: '35 mm wide and 45 mm high (about 413 × 531 pixels at 300 DPI), with a plain white or off-white background and the face taking up about 80% of the photo.' },
      { question: 'Does it remove the background?', answer: 'Not automatically. Take the photo against a plain white or light wall; you can set the fill colour for any empty edges.' },
      { question: 'How many photos fit on a 4×6 sheet?', answer: 'Eight Indian passport-size photos (35×45 mm) fit on a 4×6 inch sheet with cutting borders.' },
    ],
  },
  {
    slug: 'signature-maker', name: 'Signature Maker', tagline: 'Draw or type your signature, download a transparent PNG.', category: 'Media & Documents', kind: 'local', icon: 'Signature',
    description: 'Create your signature online: draw it with your finger or mouse, or type it in handwriting styles. Download a transparent PNG for PDFs, documents and emails. Free and private.',
    keywords: ['signature maker', 'online signature', 'draw signature', 'e signature generator', 'transparent signature png', 'digital signature maker', 'signature generator'],
    edge: [...PRIVATE, 'Transparent PNG', 'Draw or type'],
    intro: [
      'Draw your signature with a finger on a phone or with a mouse or stylus on a computer; the line follows your pressure for a natural look. Or type your name and pick a handwriting style. Choose blue, black or another ink colour.',
      'The download is trimmed to the signature and saved as a transparent PNG, so it sits cleanly on a PDF, a Word document or an email signature, or as a JPG on white. It is an image of your signature, not a legally certified digital signature (DSC). Nothing is uploaded.',
    ],
    steps: [
      { title: 'Draw or type', text: 'Sign in the box, or type your name and choose a style.' },
      { title: 'Pick the ink', text: 'Blue or black looks most natural on documents.' },
      { title: 'Download', text: 'Transparent PNG for documents, or JPG on a white background.' },
    ],
    faqs: [
      { question: 'Is this a legal digital signature?', answer: 'It is an image of your handwritten signature, fine for many everyday documents. Government filings such as MCA or income-tax often need a certified Digital Signature Certificate (DSC) or Aadhaar eSign instead.' },
      { question: 'How do I add it to a PDF?', answer: 'Open the PDF in a reader that supports images (for example Adobe Acrobat\'s Fill & Sign, or Preview on Mac) and place the PNG where you need it.' },
      { question: 'Is my signature stored?', answer: 'No. It is drawn and saved in your browser and never sent to a server.' },
    ],
  },
  {
    slug: 'barcode-generator', name: 'Barcode Generator', tagline: 'EAN-13 and UPC-A barcodes with the check digit, as PNG or SVG.', category: 'Media & Documents', kind: 'local', icon: 'Barcode',
    description: 'Generate EAN-13 and UPC-A barcodes for products. Check digit calculated or verified automatically. Download print-quality SVG or PNG. Free, no sign-up.',
    keywords: ['barcode generator', 'EAN 13 barcode generator', 'UPC barcode generator', 'barcode maker', 'product barcode', 'barcode generator India', 'check digit calculator'],
    edge: [...PRIVATE, 'Check digit added or verified', 'SVG for print'],
    intro: [
      'Enter your product number and get a scannable barcode drawn to the GS1 standard. Type 12 digits for EAN-13 (the format used in India and most of the world) and the 13th check digit is calculated for you, or type all 13 and it is verified. UPC-A, used in the USA, works the same way with 11 or 12 digits.',
      'Download a crisp SVG for packaging and labels or a PNG for quick use, in any bar colour. Remember that a barcode only identifies your product in shops if the number is licensed to your company by GS1 India.',
    ],
    steps: [
      { title: 'Choose EAN-13 or UPC-A', text: 'EAN-13 for India and most countries, UPC-A for the USA.' },
      { title: 'Enter the number', text: 'Leave off the last digit to have it calculated, or enter it to check it.' },
      { title: 'Download', text: 'SVG for printing on packaging, PNG for documents.' },
    ],
    faqs: [
      { question: 'Can I make up my own barcode number?', answer: 'For internal use (stock in your own shop), yes. To sell through retailers, Amazon or Flipkart, you need numbers licensed to you by GS1 India, otherwise they may clash with another product.' },
      { question: 'What does 890 at the start mean?', answer: '890 is the GS1 prefix for India. It shows where the number was issued, not where the product was made.' },
      { question: 'How small can I print it?', answer: 'The standard size is about 37 × 26 mm. Do not print smaller than 80% of that, and keep dark bars on a light background with clear space on both sides.' },
    ],
  },

  // ───────────────────────── Creator & Business
  {
    slug: 'url-shortener', name: 'URL Shortener', tagline: 'Short, trackable links with your own ending and a QR code.', category: 'Creator & Business', kind: 'online', icon: 'Link2',
    signIn: true, promise: 'Free, With Click Counts',
    privacy: 'Only the long link you shorten is saved, with a click count and the time of the last click. Nothing about the people who click is stored.',
    description: 'Shorten long links for free: custom endings, click counts and a QR code for every link. Manage and delete your links any time. Sign in free to create links.',
    keywords: ['url shortener', 'link shortener', 'free url shortener', 'short link generator', 'custom short link', 'shorten url', 'link with click tracking'],
    edge: ['Custom endings', 'Click counts', 'QR code for each link'],
    intro: [
      'Paste a long link, optionally choose your own ending, and get a short tomatoai.in link that is easy to share on WhatsApp, Instagram, print and SMS. Every link counts its clicks and comes with a downloadable QR code.',
      'Creating links needs a free sign-in so you can see your links later, track clicks and delete them. To keep short links trustworthy, links to raw IP addresses, local addresses and other shorteners are refused, and links used for spam or phishing are switched off.',
    ],
    steps: [
      { title: 'Paste the long link', text: 'Any http or https address.' },
      { title: 'Choose an ending (optional)', text: 'Something memorable like /s/diwali-offer, or leave it random.' },
      { title: 'Share and track', text: 'Copy the link or its QR code. Clicks appear in your list.' },
    ],
    faqs: [
      { question: 'Do the links expire?', answer: 'No. They keep working until you delete them, unless they are reported for abuse.' },
      { question: 'Can I change where a link points?', answer: 'Not at the moment. Delete the link and create a new one with the same ending.' },
      { question: 'What do you record about clicks?', answer: 'Only the number of clicks and the time of the last one. No personal data about the people who click is stored.' },
    ],
  },
  {
    slug: 'youtube-title-generator', name: 'YouTube Title & Description Generator', tagline: '10 titles, a full description, tags and thumbnail text.', category: 'Creator & Business', kind: 'ai', icon: 'Clapperboard',
    description: 'Generate YouTube titles, an SEO description with chapters, tags, hashtags and thumbnail text from a short summary of your video. Long videos and Shorts, in Hindi or English.',
    keywords: ['youtube title generator', 'youtube description generator', 'youtube tags generator', 'youtube SEO tool', 'youtube shorts title ideas', 'video title ideas'],
    edge: [...AI_EDGE, 'Chapters and tags included', 'No misleading clickbait'],
    intro: [
      'Describe your video in a few lines and add the main phrase people would search for. You get ten title options in different styles, a description whose first two lines work in search results, a chapters section, 15 to 20 tags, hashtags and short text ideas for the thumbnail.',
      'Titles are kept to a length that is not cut off in search (shorter for Shorts) and must promise only what your video delivers, because misleading titles hurt watch time. Nothing is invented: details the AI does not know appear as [placeholders].',
    ],
    steps: [
      { title: 'Describe the video', text: 'What happens, who it is for and the result or answer it gives.' },
      { title: 'Add the search phrase', text: 'The words a viewer would type, for example "best phone under 15000".' },
      { title: 'Pick and paste', text: 'Choose a title, fill the chapter times and paste everything into YouTube Studio.' },
    ],
    faqs: [
      { question: 'Do tags still matter on YouTube?', answer: 'A little. YouTube says the title, thumbnail and description matter much more, and tags mainly help with common misspellings. That is why tags come last here.' },
      { question: 'Can it write in Hindi or Hinglish?', answer: 'Yes. Choose the output language under the form.' },
      { question: 'How long should a YouTube title be?', answer: 'Up to 100 characters are allowed, but around 50 to 70 shows fully in most search results. Put the most important words first.' },
    ],
  },
  {
    slug: 'business-name-generator', name: 'Business Name Generator', tagline: '15 brandable names with meanings and domain ideas.', category: 'Creator & Business', kind: 'ai', icon: 'Store',
    description: 'Get 15 original business and brand name ideas with meanings and domain suggestions, in modern, Indian or premium styles. Plus a checklist for trademark and domain checks.',
    keywords: ['business name generator', 'brand name generator', 'company name ideas', 'shop name ideas', 'startup name generator', 'business name ideas India'],
    edge: [...AI_EDGE, 'Meaning for every name', 'Trademark check steps'],
    intro: [
      'Describe what your business does and who it serves, choose a style (modern, Indian or Sanskrit roots, descriptive, playful or premium), and get 15 name ideas in a table with what each name means and a domain idea, plus the three strongest picks.',
      'The tool cannot check whether a domain, trademark or Instagram handle is free, and it never claims to. It ends with the checks to do before you decide: the trademark search on the IP India site, the MCA name search, and saying the name out loud to real customers.',
    ],
    steps: [
      { title: 'Describe the business', text: 'What you sell, where, and what makes it different.' },
      { title: 'Choose a style', text: 'Add words to include or avoid if you have them.' },
      { title: 'Shortlist and check', text: 'Pick three, then check trademark, company name, domain and handle availability.' },
    ],
    faqs: [
      { question: 'Are these names available to register?', answer: 'Unknown: the tool cannot check registries. Search each shortlisted name on the IP India trademark search, the MCA company name search and a domain registrar before you commit.' },
      { question: 'Can I get names in Hindi?', answer: 'Choose "Indian / Sanskrit roots" for names inspired by Indian languages, or set the output language to Hindi for the explanations.' },
      { question: 'What makes a good business name?', answer: 'Short, easy to say and spell, not too close to a competitor, and with room to grow if you add products later.' },
    ],
  },
  {
    slug: 'instagram-bio-generator', name: 'Instagram Bio Generator', tagline: 'Six bios under 150 characters, with a call to action.', category: 'Creator & Business', kind: 'ai', icon: 'AtSign',
    description: 'Write an Instagram bio in seconds: six options under the 150-character limit for personal, creator and business accounts, plus searchable name field ideas.',
    keywords: ['instagram bio generator', 'instagram bio ideas', 'bio for instagram', 'instagram bio for business', 'aesthetic instagram bio', 'insta bio'],
    edge: [...AI_EDGE, 'Within the 150-character limit', 'Name field ideas'],
    intro: [
      'Tell it who you are or what the account offers, the account type and the tone, and get six bios, each within Instagram\'s 150-character limit and written with line breaks the way good bios are. Each one says who the account is for and ends with a clear call to action such as "DM to order".',
      'You also get ideas for the Name field, which Instagram search reads, such as "Riya | Pune Cakes". Combine it with the Fancy Text Generator for a styled first line. The AI does not invent follower counts, awards or prices.',
    ],
    steps: [
      { title: 'Describe the account', text: 'Who you are, what you offer and where.' },
      { title: 'Pick type and tone', text: 'Personal, creator, business or professional; friendly, witty, minimal and more.' },
      { title: 'Paste into Instagram', text: 'Copy a bio and paste it into Edit profile. Check the character count there.' },
    ],
    faqs: [
      { question: 'How long can an Instagram bio be?', answer: '150 characters, including spaces and emojis. The Name field allows 30 characters and is searchable, so put a keyword there.' },
      { question: 'Can I use fancy fonts in my bio?', answer: 'Yes. Paste a line into the Fancy Text Generator for Unicode styles, but keep key words plain so search and screen readers understand them.' },
      { question: 'Can it write bios in Hindi?', answer: 'Yes. Choose Hindi or Hinglish as the output language.' },
    ],
  },
  {
    slug: 'fancy-text-generator', name: 'Fancy Text Generator', tagline: 'Bold, italic, cursive and 15 more styles to copy and paste.', category: 'Creator & Business', kind: 'local', icon: 'CaseSensitive',
    description: 'Turn text into fancy fonts for Instagram, WhatsApp and X: bold, italic, cursive, gothic, bubble, small caps, upside down and more. Copy and paste anywhere. Free.',
    keywords: ['fancy text generator', 'stylish name generator', 'instagram fonts', 'cool fonts copy paste', 'bold text generator', 'cursive text generator', 'stylish text for whatsapp'],
    edge: [...PRIVATE, '18 styles at once', 'One-tap copy'],
    intro: [
      'Type a name or a line and see it in 18 styles at once: bold, italic, script, gothic, double-struck, monospace, bubble, squared, wide, small caps, strikethrough, underline, upside down and more. Tap Copy and paste it into an Instagram bio, a WhatsApp status, a YouTube channel name or a game nickname.',
      'These are special Unicode characters rather than a font, which is why they paste anywhere. Use them for one line, not your whole bio: screen readers and search may not read them as normal words, and a few older phones show empty boxes for rarer styles.',
    ],
    steps: [
      { title: 'Type your text', text: 'Your name, a bio line or a heading.' },
      { title: 'Pick a style', text: 'All 18 styles update as you type.' },
      { title: 'Copy and paste', text: 'Tap Copy next to the one you like and paste it where you need it.' },
    ],
    faqs: [
      { question: 'Why do some styles show boxes on my phone?', answer: 'Older phones may not have every Unicode character. Bold, italic and script work almost everywhere; check on your phone before using rarer styles.' },
      { question: 'Do fancy fonts hurt Instagram search?', answer: 'Instagram may not match styled letters to normal words, so keep your name and keywords in plain text and use styles for decoration.' },
      { question: 'Do Hindi letters change style?', answer: 'No. Unicode style letters exist only for English letters and digits; other characters stay as they are.' },
    ],
  },

  // ───────────────────────── Everyday Utilities
  {
    slug: 'typing-speed-test', name: 'Typing Speed Test', tagline: 'Find your WPM and accuracy in 30 seconds to 5 minutes.', category: 'Everyday Utilities', kind: 'local', icon: 'Keyboard',
    description: 'Free typing speed test: check your words per minute (WPM) and accuracy with 30 second to 5 minute tests. Practise for SSC, job tests and data entry. Your best score is saved.',
    keywords: ['typing speed test', 'typing test', 'WPM test', 'typing speed test in English', 'typing practice', 'SSC typing test practice', 'online typing test'],
    edge: [...PRIVATE, 'Net WPM, as exams count it', 'Best score saved'],
    intro: [
      'Pick a test length, start typing the passage, and the timer starts with your first key. Correct letters turn green and mistakes red as you go, and at the end you see your net words per minute, gross speed and accuracy. Your best score is saved on this device so you can track progress.',
      'Speed is counted the standard way: every five characters count as one word, and uncorrected mistakes are subtracted, as most typing exams do. Passages are everyday English with normal punctuation. Pasting is disabled so the score is honest.',
    ],
    steps: [
      { title: 'Choose a length', text: '30 seconds for a quick check, 5 minutes for exam-style stamina.' },
      { title: 'Start typing', text: 'Look at the screen, not the keys. Backspace is allowed.' },
      { title: 'Read your score', text: 'Net WPM and accuracy. Share it or try again with a new passage.' },
    ],
    faqs: [
      { question: 'What is a good typing speed?', answer: 'An average adult types about 35 to 40 WPM. Around 50 WPM with 95% accuracy is good for office jobs, and many data-entry roles ask for 35 WPM or more.' },
      { question: 'What speed does the SSC typing test need?', answer: 'SSC CHSL asks for 35 words per minute in English or 30 in Hindi, counted on a 10-minute test. This English test helps you practise speed and accuracy, but uses a different passage and keyboard rules from the exam.' },
      { question: 'How is WPM calculated?', answer: 'Characters typed divided by 5, divided by minutes, then minus one word for each mistake left uncorrected per minute (net WPM).' },
    ],
  },
  {
    slug: 'spin-the-wheel', name: 'Spin the Wheel', tagline: 'A fair random picker, name wheel and team maker.', category: 'Everyday Utilities', kind: 'local', icon: 'Disc3',
    description: 'Spin a wheel to pick a random name or option, pick several winners, or split a list into random teams. Fair, cryptographic randomness. Free for classrooms, giveaways and games.',
    keywords: ['spin the wheel', 'random name picker', 'wheel of names', 'random picker', 'team generator', 'lucky draw wheel', 'random wheel spinner'],
    edge: [...PRIVATE, 'Truly fair picks', 'Teams and multi-winner draws'],
    intro: [
      'Type or paste your names or options, one per line, and spin the wheel. It lands on a random choice with a short animation, and can remove each winner so the next spin picks someone else. Switch to Pick names to draw several winners at once, or Make teams to split a class or group into random, even teams.',
      'Every result uses your browser\'s cryptographic random generator, so each option has exactly the same chance. Your list is saved on this device for next time and is never uploaded. Good for classrooms, giveaways, deciding dinner or choosing who goes first.',
    ],
    steps: [
      { title: 'Enter options', text: 'One name or option per line, up to 100.' },
      { title: 'Spin, pick or make teams', text: 'Choose the mode and press the button.' },
      { title: 'Share the result', text: 'Copy the winners or teams, or remove the winner and spin again.' },
    ],
    faqs: [
      { question: 'Is the wheel really random?', answer: 'Yes. The result is chosen with crypto.getRandomValues, the same random source used for passwords, before the animation starts, with no bias toward any position.' },
      { question: 'Can I use it for a giveaway?', answer: 'Yes. For transparency, share your screen or record the spin, and use "Pick names" if you need several winners at once.' },
      { question: 'Is my list saved?', answer: 'Only in this browser on this device, so it is there next time. Nothing is sent to a server.' },
    ],
  },
  {
    slug: 'online-timer', name: 'Online Timer, Stopwatch & Pomodoro', tagline: 'Countdown timer, lap stopwatch and Pomodoro focus timer.', category: 'Everyday Utilities', kind: 'local', icon: 'Timer',
    description: 'Free online timer with alarm, stopwatch with laps, and a Pomodoro focus timer. Full screen, works in a background tab, time shown in the tab title. No app needed.',
    keywords: ['online timer', 'stopwatch', 'pomodoro timer', 'countdown timer', 'timer with alarm', '5 minute timer', 'study timer'],
    edge: [...PRIVATE, 'Accurate in background tabs', 'Full screen and alarm'],
    intro: [
      'Three timers in one page. The countdown timer has quick presets from 1 minute to an hour and beeps when time is up. The stopwatch counts to hundredths of a second and records laps. The Pomodoro timer alternates focus and break periods (25 and 5 minutes by default) and counts your rounds.',
      'Time is taken from your device clock, so it stays accurate even when you switch tabs or your phone screen dims. The remaining time also shows in the browser tab title, and full-screen mode works well on a classroom projector or a TV.',
    ],
    steps: [
      { title: 'Choose a mode', text: 'Timer, Stopwatch or Pomodoro.' },
      { title: 'Set and start', text: 'Pick a preset or type the time, then press Start.' },
      { title: 'Hear the alarm', text: 'A beep (and a notification, if you allow it) tells you when time is up.' },
    ],
    faqs: [
      { question: 'Will the timer work if I switch tabs?', answer: 'Yes. It uses the real time from your device clock, so it stays correct in the background. Keep the tab open: closing it stops the timer.' },
      { question: 'What is the Pomodoro technique?', answer: 'You work with full focus for 25 minutes, take a 5-minute break, and repeat; after about four rounds take a longer break. It helps with studying and deep work.' },
      { question: 'Why did the alarm not make a sound?', answer: 'Check that your device is not muted. Some browsers block sound until you have clicked on the page once, which pressing Start does.' },
    ],
  },
];
