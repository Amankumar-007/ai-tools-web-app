import type { ToolGuide } from './guides';

/**
 * Guides for the December 2026 tools. Worked examples are the tools' own results for the inputs shown (checked by
 * running the calculation libraries). Tax figures use the FY 2026-27 rules.
 */
export const GUIDES_NEW: Record<string, ToolGuide> = {
  'income-tax-calculator': {
    heading: 'How income tax is calculated for FY 2026-27, new vs old regime',
    see: ['salary-calculator', 'fd-rd-calculator', 'sip-calculator', 'emi-calculator'],
    sections: [
      {
        title: 'The steps, in order',
        paragraphs: [
          'Start with gross income: salary (with bonus) plus other income taxed at slab rates, such as FD interest. Subtract the standard deduction (₹75,000 in the new regime, ₹50,000 in the old) and any deductions your regime allows. What is left is taxable income. Apply the slab rates to it, take off the section 87A rebate if you qualify, add surcharge on very high incomes, and finally add 4% health and education cess.',
          'The new regime allows almost no deductions apart from the standard deduction and the employer\'s NPS contribution, but its slabs are lower. The old regime has higher slabs but keeps 80C, 80D, HRA, home-loan interest and the rest.',
        ],
        list: ['New regime: nil to ₹4 lakh, 5% to ₹8 lakh, 10% to ₹12 lakh, 15% to ₹16 lakh, 20% to ₹20 lakh, 25% to ₹24 lakh, 30% above.', 'Old regime (below 60): nil to ₹2.5 lakh, 5% to ₹5 lakh, 20% to ₹10 lakh, 30% above.', 'Rebate: up to ₹60,000 if taxable income is ₹12 lakh or less (new); up to ₹12,500 if ₹5 lakh or less (old).'],
      },
      {
        title: 'Worked example: ₹15 lakh salary',
        paragraphs: [
          'Enter a salary of ₹15,00,000 with ₹1,50,000 under 80C and ₹25,000 under 80D (the form\'s starting values). In the new regime, taxable income is ₹14,25,000 and the tax comes to ₹97,500 including cess. In the old regime, the deductions bring taxable income down to ₹12,75,000, but the higher slabs make the tax ₹2,02,800. The new regime saves ₹1,05,300 a year.',
          'For the old regime to win at this salary you would need far larger deductions, for example a big HRA exemption plus home-loan interest. Enter your real figures: the calculator does the comparison both ways.',
        ],
      },
      {
        title: 'Just above ₹12 lakh: marginal relief',
        paragraphs: [
          'A salary of ₹12,85,000 gives taxable income of ₹12,10,000 in the new regime. The slab tax would be ₹61,500, but marginal relief limits the tax to the income above ₹12 lakh, ₹10,000, so you pay ₹10,400 with cess. The calculator applies this automatically and notes it under the result. The same kind of relief applies where surcharge starts at ₹50 lakh.',
        ],
      },
    ],
  },

  'salary-calculator': {
    heading: 'CTC to in-hand salary: what is deducted and why',
    see: ['income-tax-calculator', 'emi-calculator', 'sip-calculator', 'fd-rd-calculator'],
    sections: [
      {
        title: 'What sits inside a CTC',
        paragraphs: [
          'Cost to company is everything your employer spends on you in a year. Part of it never reaches your account monthly: the employer\'s PF contribution goes to your EPF account, gratuity is set aside and paid only if you leave after five years, and variable pay depends on performance. The rest is your fixed gross salary, from which your own PF, professional tax and income tax are deducted.',
        ],
        list: ['Basic pay: usually 40% to 50% of CTC; PF and gratuity are worked out from it.', 'PF: 12% of basic from you and 12% from the employer, often capped at ₹1,800 a month each.', 'Gratuity: about 4.81% of basic when included in CTC.', 'Professional tax: up to ₹2,500 a year, set by your state.'],
      },
      {
        title: 'Worked example: ₹12 lakh CTC',
        paragraphs: [
          'With the starting values (basic 40%, PF capped, gratuity in CTC, 10% variable, ₹2,400 professional tax, new regime): basic is ₹4,80,000, employer PF ₹21,600, gratuity ₹23,088 and variable pay ₹1,20,000, leaving a fixed gross of ₹10,35,312. Taxable income is ₹10,80,312, below ₹12 lakh, so income tax is nil.',
          'Monthly in-hand pay from fixed salary is ₹84,276. If the full bonus is paid, the year\'s take-home is ₹11,31,312, an average of ₹94,276 a month. Switch the same CTC to the old regime with no extra deductions and tax becomes ₹1,42,369, cutting monthly in-hand to about ₹73,644.',
        ],
      },
      {
        title: 'Reading your offer letter',
        paragraphs: [
          'Look for the basic pay, whether PF is "12% of basic" or "restricted to ₹1,800", and whether gratuity and insurance are listed inside the CTC. Enter those and the result will be close to your payslip. Ask HR when the variable pay is paid and on what it depends: it is the part most likely to differ.',
        ],
      },
    ],
  },

  'fd-rd-calculator': {
    heading: 'FD and RD interest: how banks calculate maturity',
    see: ['sip-calculator', 'income-tax-calculator', 'emi-calculator', 'percentage-calculator'],
    sections: [
      {
        title: 'Fixed deposit formula',
        paragraphs: [
          'A cumulative FD adds interest back every quarter, so interest earns interest. Maturity = P × (1 + r ÷ 400)^(4 × years), where P is the deposit and r the yearly rate in percent. A non-cumulative FD pays the interest out instead, so the deposit stays the same and you get P × r ÷ 1,200 each month (slightly less at some banks, which discount monthly payouts).',
        ],
      },
      {
        title: 'Worked example: ₹1 lakh at 7% for 5 years',
        paragraphs: [
          'Enter ₹1,00,000, 7% and 5 years with quarterly compounding. The maturity is ₹1,41,478, of which ₹41,478 is interest. The effective yearly yield is 7.19%, a little above 7% because of compounding. The yearly table shows the balance growing from ₹1,07,186 after one year to ₹1,41,478. As a monthly-payout FD, the same deposit pays about ₹583 a month.',
        ],
      },
      {
        title: 'Recurring deposit example and tax',
        paragraphs: [
          'Switch to RD and enter ₹5,000 a month at 7% for 5 years. You deposit ₹3,00,000 and receive ₹3,59,664 at maturity, so ₹59,664 is interest. Each instalment earns for a different length of time, which is why RD interest is lower than an FD of the same total.',
          'Interest from both is taxable at your slab rate. Banks deduct 10% TDS once your interest at that bank crosses ₹50,000 in a year (₹1 lakh for senior citizens); tick the TDS option to see the estimate.',
        ],
      },
    ],
  },

  'internet-speed-test': {
    heading: 'How to test your internet speed properly, and what the numbers mean',
    see: ['what-is-my-ip', 'online-timer', 'typing-speed-test', 'json-formatter'],
    sections: [
      {
        title: 'The four numbers',
        paragraphs: [
          'Download speed is how fast data reaches you, which matters for streaming, browsing and downloads. Upload speed matters for video calls, sending files and posting videos. Ping (latency) is the time for a tiny message to go to the server and back, in milliseconds; low ping makes calls and games feel responsive. Jitter is how much ping varies; high jitter causes choppy calls even on a fast line.',
          'The test measures ping several times, then downloads and uploads files of growing size and reports a high but sustained speed rather than a single burst.',
        ],
      },
      {
        title: 'Getting an accurate result',
        paragraphs: [],
        list: ['Pause downloads, streaming and updates on every device on the network.', 'Test near the router on 5 GHz Wi-Fi, or with a cable, to see what the plan delivers.', 'Run it two or three times at different hours; evenings are often slower.', 'Phones and laptops more than a few years old may not reach gigabit speeds.'],
      },
      {
        title: 'When to call your provider',
        paragraphs: [
          'If wired or near-router results stay far below your plan at several times of day, share the result with your broadband provider. Note the time and the server location shown, and restart the router before calling: it fixes a surprising number of slow connections.',
        ],
      },
    ],
  },

  'what-is-my-ip': {
    heading: 'What your IP address is, and what it reveals',
    see: ['internet-speed-test', 'password-generator', 'base64-encoder-decoder', 'json-formatter'],
    sections: [
      {
        title: 'Public and private addresses',
        paragraphs: [
          'Your router gives each device at home a private address such as 192.168.1.5, which only works inside your network. When you go online, every device shares the router\'s public address, assigned by your internet provider. Websites see that public address, and that is what this page shows. On mobile data, many users can share one public address through the provider\'s gateway.',
        ],
      },
      {
        title: 'Uses of the check',
        paragraphs: [],
        list: ['Giving IT support or a hosting company your address to allow-list it.', 'Checking that a VPN is working: the address and location should change when it is on.', 'Seeing whether your network has IPv6.', 'Confirming which network you are on when troubleshooting Wi-Fi and mobile data.'],
      },
      {
        title: 'How private is it?',
        paragraphs: [
          'An IP address points to your provider and a rough area, not your home. The location shown is a city-level estimate and is often the city of your provider\'s equipment. This page does not keep a record of your address. If you would rather websites did not see your provider\'s address at all, a reputable VPN replaces it with the VPN\'s own.',
        ],
      },
    ],
  },

  'json-formatter': {
    heading: 'Format and validate JSON: common errors and how to fix them',
    see: ['base64-encoder-decoder', 'diff-checker', 'text-toolkit', 'password-generator'],
    sections: [
      {
        title: 'Reading the error message',
        paragraphs: [
          'When JSON is invalid, the tool shows the line and column where the parser gave up. The mistake is usually at that spot or just before it. For example, {"a":1,} fails at line 1, column 8 with "Expected double-quoted property name", because a trailing comma promises another key that never comes.',
        ],
        list: ['Trailing comma after the last item: remove it.', 'Single quotes: JSON needs "double quotes" around keys and strings.', 'Missing comma between two items: the error points at the start of the second item.', 'Comments (// or /* */): JSON does not allow them; remove them.', 'Unquoted keys like {name: "x"}: write {"name": "x"}.'],
      },
      {
        title: 'Pretty, minified and sorted',
        paragraphs: [
          'Pretty-printing adds line breaks and indentation so people can read the structure; minifying removes them to make the smallest file for sending over a network. Sorting keys puts every object\'s keys in A to Z order: {"b":1,"a":[1,2]} becomes an object with "a" first. That makes two versions easy to compare in the Diff Checker.',
        ],
      },
    ],
  },

  'base64-encoder-decoder': {
    heading: 'Base64 and URL encoding explained, with examples',
    see: ['json-formatter', 'diff-checker', 'password-generator', 'text-toolkit'],
    sections: [
      {
        title: 'What Base64 does',
        paragraphs: [
          'Base64 rewrites any data using 64 safe characters (A-Z, a-z, 0-9, + and /) so it can travel through systems built for plain text, such as email, JSON and URLs. Every 3 bytes become 4 characters, so the result is about a third larger. The URL-safe variant uses - and _ instead of + and / and drops the = padding, so it can sit in a link: "hi?>" encodes to aGk_Pg.',
          'Text is first turned into UTF-8 bytes, so "Namaste ₹500 मिलेगा? 😀" encodes and decodes back exactly. Base64 hides nothing: anyone can decode it, so never treat it as encryption.',
        ],
      },
      {
        title: 'URL encoding',
        paragraphs: [
          'Links may only contain certain characters. URL encoding replaces the others with % codes: a space becomes %20, & becomes %26, = becomes %3D and ₹ becomes %E2%82%B9. Encode each value you put in a query string, for example a search term or a WhatsApp message, so a stray & does not cut the link short.',
        ],
      },
    ],
  },

  'diff-checker': {
    heading: 'How to compare two texts and find every change',
    see: ['json-formatter', 'text-toolkit', 'base64-encoder-decoder', 'rewrite-fix'],
    sections: [
      {
        title: 'How the comparison works',
        paragraphs: [
          'The tool finds the longest run of lines the two texts share and marks everything else as added, removed or changed, the same approach git uses. When a removed line and an added line sit in the same place, it shows them as one changed line and highlights the exact words that differ.',
          'In the sample on the page, comparing five lines with six gives one added line ("Typing speed test"), two changed lines and three unchanged ones.',
        ],
      },
      {
        title: 'Useful options',
        paragraphs: [],
        list: ['Ignore case: "Price" and "price" count as the same.', 'Ignore extra spaces: useful for text copied from PDFs or emails with uneven spacing.', 'Only show changes: hides unchanged lines in long documents.', 'One column: easier to read on a phone.'],
      },
      {
        title: 'Good uses',
        paragraphs: [
          'Checking what changed between two versions of a contract or offer letter, reviewing edits to an article, comparing two configuration files, or confirming that a document you received matches the one you sent. Sort the keys of JSON files in the JSON Formatter first, so the order of keys does not show up as a change.',
        ],
      },
    ],
  },

  'color-picker': {
    heading: 'Colour codes, contrast and palettes, explained',
    see: ['favicon-generator', 'image-converter', 'qr-code-generator', 'passport-photo-maker'],
    sections: [
      {
        title: 'HEX, RGB, HSL and CMYK',
        paragraphs: [
          'They describe the same colour in different ways. HEX (#F97316) is the compact web and design-tool format. RGB gives red, green and blue from 0 to 255: the same orange is 249, 115, 22. HSL describes hue, saturation and lightness (25°, 95%, 53%), handy for making lighter or darker versions. CMYK (0, 54, 91, 2) is the ink mix for printing, given here as a starting point.',
        ],
      },
      {
        title: 'Contrast for readable text',
        paragraphs: [
          'WCAG measures contrast as a ratio from 1:1 to 21:1. Normal text needs at least 4.5:1 and large text 3:1. The orange above on white scores only 2.80:1, so white text on that orange is hard to read, while black text on it passes even the strict AAA level. Check every button and banner colour this way.',
        ],
      },
      {
        title: 'Building a small palette',
        paragraphs: [
          'Use tints (mixed with white) for backgrounds and shades (mixed with black) for hover states and text. Complementary colours sit opposite on the colour wheel and suit a single accent; analogous colours are neighbours and feel calm. Upload a photo or logo to pull out its main colours as a start.',
        ],
      },
    ],
  },

  'passport-photo-maker': {
    heading: 'Passport size photo sizes in India, and how to get them right',
    see: ['image-converter', 'signature-maker', 'pdf-converter', 'color-picker'],
    sections: [
      {
        title: 'Common sizes',
        paragraphs: [],
        list: ['Indian passport and most Indian forms: 35 × 45 mm (3.5 × 4.5 cm).', 'Indian visa, OCI and US passport or visa: 2 × 2 inch (51 × 51 mm), square.', 'PAN card: 25 × 35 mm.', 'Stamp size: 20 × 25 mm.', 'UK and Schengen visas: 35 × 45 mm.', 'Canada passport: 50 × 70 mm.'],
      },
      {
        title: 'Taking a photo that is accepted',
        paragraphs: [
          'Stand about a metre from a plain white or off-white wall with light falling evenly on your face, and have someone take the photo at eye level. Look straight at the camera with a neutral expression, both ears visible if possible, no cap and no glare on glasses. Recent photos are required: most forms ask for one taken in the last six months.',
          'In the tool, zoom and drag until your face fills the orange oval: the head should take up most of the height with a little space above it.',
        ],
      },
      {
        title: 'Printing',
        paragraphs: [
          'Download the 4 × 6 inch sheet: eight 35 × 45 mm photos fit on it with cutting gaps (twelve PAN-size, or two 2 × 2 inch). A4 holds thirty 35 × 45 mm photos. Any photo studio or print shop can print a 4 × 6 for a few rupees; ask for glossy or matte photo paper, not plain paper.',
        ],
      },
    ],
  },

  'signature-maker': {
    heading: 'How to make a clean digital signature image',
    see: ['pdf-tools', 'passport-photo-maker', 'invoice-generator', 'pdf-converter'],
    sections: [
      {
        title: 'Drawing a natural signature',
        paragraphs: [
          'On a phone, turn it sideways for more room and sign with one finger at your normal speed: slow, careful strokes look shaky. On a computer, a touchpad or stylus works better than a mouse. Use Undo to remove the last stroke and keep trying until it looks like the signature on your documents.',
        ],
      },
      {
        title: 'Transparent PNG vs JPG',
        paragraphs: [
          'A transparent PNG has no background, so only the ink shows when you place it on a PDF, a letterhead or a coloured email signature. Use JPG only where a form asks for a signature photo on a white background, such as some job and exam applications that set file-size limits.',
        ],
      },
      {
        title: 'Where an image signature is enough',
        paragraphs: [
          'Image signatures are common on invoices, quotes, offer acceptances, internal approvals and email signatures. Filings that need a legally verifiable signature, such as company (MCA) forms and some tax and court documents, require a Digital Signature Certificate or Aadhaar eSign. Keep your signature file private and do not post it publicly.',
        ],
      },
    ],
  },

  'barcode-generator': {
    heading: 'EAN-13 barcodes: check digits, prefixes and printing',
    see: ['qr-code-generator', 'invoice-generator', 'gst-calculator', 'url-shortener'],
    sections: [
      {
        title: 'How the check digit works',
        paragraphs: [
          'The last digit of an EAN-13 or UPC-A code is a check digit that lets scanners catch misreads. Starting from the right of the first digits, multiply them alternately by 3 and 1, add everything up and take the amount needed to reach the next multiple of 10. For 890123456789 the check digit is 0, giving 8901234567890; for 400638133393 it is 1. Type 12 digits and the tool adds it; type 13 and it is verified.',
        ],
      },
      {
        title: 'Where your numbers come from',
        paragraphs: [
          'Retail barcodes identify a product worldwide, so the numbers are issued by GS1. In India, GS1 India licenses a company prefix starting with 890, and you number your products inside it. Codes for use only inside your own shop or warehouse can be any number, but keep them separate from real retail codes.',
        ],
      },
      {
        title: 'Printing so it scans',
        paragraphs: [],
        list: ['Use the SVG for packaging: it stays sharp at any size.', 'Nominal size is about 37 × 26 mm; do not go below 80%.', 'Dark bars on a white or light background; red bars do not scan.', 'Leave a blank margin on both sides of the bars.'],
      },
    ],
  },

  'url-shortener': {
    heading: 'Short links: when to use them and how to keep them trustworthy',
    see: ['qr-code-generator', 'fancy-text-generator', 'instagram-bio-generator', 'caption-writer'],
    sections: [
      {
        title: 'Good uses',
        paragraphs: [
          'Short links help where long addresses look messy or are hard to type: printed flyers, SMS, WhatsApp broadcasts, Instagram bios, slide decks and spoken announcements. A custom ending such as /s/diwali-offer is easier to remember, and click counts show which channel worked.',
        ],
      },
      {
        title: 'Pair it with a QR code',
        paragraphs: [
          'Download the QR code for any short link and print it on posters, menus and packaging. Because the QR code holds the short link, it stays small and simple to scan.',
        ],
      },
      {
        title: 'Keeping links safe',
        paragraphs: [
          'People are rightly careful about short links, because they hide where a link goes. For that reason this shortener refuses links to raw IP addresses, local or intranet addresses, and other shortening services, and switches off links used for spam, phishing or malware. Use short links only for pages you trust and say what the link is when you share it.',
        ],
      },
    ],
  },

  'youtube-title-generator': {
    heading: 'Writing YouTube titles and descriptions that get clicked',
    see: ['youtube-thumbnail-downloader', 'caption-writer', 'content-calendar', 'instagram-bio-generator'],
    sections: [
      {
        title: 'What makes a strong title',
        paragraphs: [
          'A good title tells a viewer exactly what they get and makes them curious enough to click, in words they would search for. Put the key phrase early, keep it to roughly 50 to 70 characters so it is not cut off, and make sure the video delivers on it: viewers who leave in the first seconds tell YouTube the title over-promised.',
        ],
      },
      {
        title: 'Descriptions and chapters',
        paragraphs: [
          'The first two lines show under the video in search, so they should summarise it in plain words. Chapters (timestamps starting at 00:00) let viewers jump to the part they want and can appear as key moments in Google search. The generator writes them with [00:00] placeholders; fill in your real times before publishing.',
        ],
      },
      {
        title: 'Getting better ideas',
        paragraphs: [
          'Give the generator specifics: the result, the price, the number of items tested, who the video is for. "I tested 5 budget phones under ₹15,000 for 7 days" produces far stronger titles than "phone review". Test two titles over time in YouTube Studio and keep the one with the better click-through rate.',
        ],
      },
    ],
  },

  'business-name-generator': {
    heading: 'How to choose a business name in India',
    see: ['invoice-generator', 'instagram-bio-generator', 'url-shortener', 'letter-writer'],
    sections: [
      {
        title: 'What makes a name work',
        paragraphs: [],
        list: ['Easy to say on the phone and to spell after hearing it once.', 'Short enough for a logo, a shop board and an Instagram handle.', 'Not confusingly close to a competitor or a famous brand.', 'Broad enough to grow beyond your first product.', 'No awkward meaning in the languages your customers speak.'],
      },
      {
        title: 'Checks before you decide',
        paragraphs: [
          'Search the trademark register on the IP India website in the class that covers your goods or services, and the company name search on the MCA portal if you will register a company or LLP. Check that a .in or .com domain and the social media handles are free. The generator cannot check any of this, so it gives domain ideas only.',
        ],
      },
      {
        title: 'Getting better suggestions',
        paragraphs: [
          'Say what makes you different, where you sell and who buys. "Home-made pickles by women from Jaipur, sold online across India" gives the generator much more to work with than "pickle shop". Ask for a second batch with a different style and shortlist your three favourites from both.',
        ],
      },
    ],
  },

  'instagram-bio-generator': {
    heading: 'How to write an Instagram bio that gets followers and customers',
    see: ['fancy-text-generator', 'caption-writer', 'url-shortener', 'content-calendar'],
    sections: [
      {
        title: 'The parts of a good bio',
        paragraphs: [
          'In 150 characters, answer three questions for a visitor: who is this, what will I get if I follow, and what should I do next. For a business that means what you sell, one detail that sets you apart (eggless, same-day delivery, handmade) and a call to action such as "DM to order".',
        ],
        list: ['Name field (30 characters): add a keyword, such as "Riya | Pune Cakes"; it is searchable.', 'Bio (150 characters): who, what, why you, and the call to action.', 'Link: one link, or a short link to a page with several.'],
      },
      {
        title: 'Using styled text and emojis',
        paragraphs: [
          'A styled first line from the Fancy Text Generator can catch the eye, but keep key words in plain text so search and screen readers understand them. Emojis work as bullet points and save characters; one per line is plenty.',
        ],
      },
    ],
  },

  'fancy-text-generator': {
    heading: 'Fancy fonts for Instagram and WhatsApp: how they work',
    see: ['instagram-bio-generator', 'caption-writer', 'text-toolkit', 'youtube-title-generator'],
    sections: [
      {
        title: 'Why they paste anywhere',
        paragraphs: [
          'Apps let you type only one font, so these styles are not fonts at all. Unicode, the standard that defines every character, includes complete alphabets of mathematical bold, italic, script, gothic (fraktur), double-struck and monospace letters, plus circled, squared and full-width forms. The tool swaps each English letter and digit for its styled twin: "Aman 123" in bold becomes 𝐀𝐦𝐚𝐧 𝟏𝟐𝟑.',
          'Small caps and upside-down text borrow similar-looking letters from other alphabets, and strikethrough and underline add combining marks after each letter.',
        ],
      },
      {
        title: 'Use them with care',
        paragraphs: [],
        list: ['Screen readers may read each styled letter separately, or skip it.', 'Search inside apps may not match styled words, so keep your name plain.', 'Some older phones show empty boxes for rarer styles; test on your own phone.', 'Hindi and other scripts have no styled versions and stay unchanged.'],
      },
    ],
  },

  'typing-speed-test': {
    heading: 'How typing speed is measured, and how to improve it',
    see: ['online-timer', 'text-toolkit', 'study-planner', 'spin-the-wheel'],
    sections: [
      {
        title: 'WPM and accuracy',
        paragraphs: [
          'Words per minute uses a standard word of five characters, spaces included, so long and short words count fairly. Gross WPM is characters typed ÷ 5 ÷ minutes. Net WPM, the main score here, then subtracts the mistakes you left uncorrected, one word per mistake per minute. Accuracy is the share of typed characters that match the text.',
          'Fixing a mistake with backspace costs time but protects accuracy, which most exams weigh heavily. Aim for 95% accuracy or better before chasing speed.',
        ],
      },
      {
        title: 'A practice routine that works',
        paragraphs: [],
        list: ['Sit straight with fingers resting on the home row (ASDF and JKL;).', 'Look at the screen, not the keyboard, even if you slow down at first.', 'Do three 1-minute tests a day and one 5-minute test a week to build stamina.', 'Practise the keys you miss most and the punctuation your exam uses.'],
      },
      {
        title: 'For government typing tests',
        paragraphs: [
          'Exams such as SSC CHSL set a minimum of 35 words per minute in English or 30 in Hindi over 10 minutes, with their own rules for counting errors. Use the 5-minute test here to build speed and accuracy in English, and practise on the exam\'s own software and keyboard layout before the test.',
        ],
      },
    ],
  },

  'spin-the-wheel': {
    heading: 'Fair random picks for classrooms, giveaways and teams',
    see: ['online-timer', 'bill-splitter', 'password-generator', 'typing-speed-test'],
    sections: [
      {
        title: 'Why the picks are fair',
        paragraphs: [
          'Many random pickers use Math.random, which is fine for games but not designed to be unpredictable. This one uses crypto.getRandomValues, the browser\'s cryptographic generator, and removes the small bias that appears when random numbers are squeezed into a list length. The winner is chosen before the wheel starts spinning, and the animation simply lands on it.',
        ],
      },
      {
        title: 'Three ways to use it',
        paragraphs: [],
        list: ['Spin the wheel: one winner at a time, with "remove the winner" for turn-taking.', 'Pick names: draw several winners at once for a giveaway or a lucky draw.', 'Make teams: shuffle the list and deal it into teams that differ by at most one person.'],
      },
      {
        title: 'Running a transparent giveaway',
        paragraphs: [
          'Paste the full list of eligible entries, show it to your audience, and screen-record the draw. Announce the rules first, such as how many winners and whether one person can win twice, and use Pick names for several winners so everyone is drawn in one go.',
        ],
      },
    ],
  },

  'online-timer': {
    heading: 'Using a timer, stopwatch and Pomodoro to get more done',
    see: ['day-planner', 'study-planner', 'typing-speed-test', 'spin-the-wheel'],
    sections: [
      {
        title: 'The Pomodoro technique',
        paragraphs: [
          'Choose one task, work on it with full attention for 25 minutes, then take a 5-minute break away from the screen. Repeat; after four rounds take a longer break of 15 to 30 minutes. Short, fixed sessions make it easier to start and keep distractions for the breaks. Adjust the lengths in the tool: some people prefer 50 minutes of focus and 10 of rest.',
        ],
      },
      {
        title: 'Everyday timers',
        paragraphs: [],
        list: ['Cooking and tea: set the time with one tap from the presets.', 'Exams and mock tests: run a full-screen countdown on a projector.', 'Workouts: use the stopwatch with laps for intervals and rounds.', 'Meetings and presentations: keep each speaker to time.'],
      },
      {
        title: 'Accuracy',
        paragraphs: [
          'Browsers slow down hidden tabs, so timers that count ticks drift. This one compares against your device clock on every update, so the time stays correct after you switch tabs or your screen dims. Keep the tab open until the alarm sounds.',
        ],
      },
    ],
  },
};
