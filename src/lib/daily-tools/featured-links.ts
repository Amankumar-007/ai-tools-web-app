/**
 * A short, client-safe list of the Daily Tools that the home page and the footer link to. The whole registry is
 * deliberately kept out of the browser (it is long), so these few names and one-liners are repeated here; a unit test
 * checks that every entry still matches the registry.
 *
 * Why this exists: search engines find pages by following links, and the footer is on every AI-tool page, so a link
 * here is a link from hundreds of pages.
 */
/** How the home page groups the tools. The footer ignores it and just lists them in the order below. */
export const FEATURED_GROUPS = ['Money and business', 'Documents and images', 'Create and share', 'Everyday'] as const;
export type FeaturedGroup = (typeof FEATURED_GROUPS)[number];

export interface FeaturedLink { slug: string; name: string; tagline: string; group: FeaturedGroup }

export const FEATURED_DAILY_TOOLS: readonly FeaturedLink[] = [
  { slug: 'emi-calculator', name: 'EMI Calculator', tagline: 'See your EMI, total interest and how prepayment saves you money.', group: 'Money and business' },
  { slug: 'gst-calculator', name: 'GST Calculator', tagline: 'Add or remove GST with the CGST/SGST/IGST split.', group: 'Money and business' },
  { slug: 'income-tax-calculator', name: 'Income Tax Calculator', tagline: 'New vs old regime for FY 2026-27, slab by slab.', group: 'Money and business' },
  { slug: 'salary-calculator', name: 'CTC to In-hand Salary Calculator', tagline: 'What actually reaches your bank from your CTC.', group: 'Money and business' },
  { slug: 'sip-calculator', name: 'SIP & Investment Calculator', tagline: "Project SIP, step-up SIP and lump sum growth, in today's money too.", group: 'Money and business' },
  { slug: 'pdf-converter', name: 'PDF Converter', tagline: 'Turn a PDF into Word, Excel, text, Markdown, HTML or images.', group: 'Documents and images' },
  { slug: 'pdf-tools', name: 'PDF Toolkit', tagline: 'Merge, split, reorder, rotate and delete pages, or turn images into a PDF.', group: 'Documents and images' },
  { slug: 'qr-code-generator', name: 'QR Code Generator', tagline: 'QR codes for UPI payments, WhatsApp, Wi-Fi, links and contacts.', group: 'Create and share' },
  { slug: 'invoice-generator', name: 'GST Invoice Generator', tagline: 'Professional GST invoices as PDF, with a UPI payment QR.', group: 'Money and business' },
  { slug: 'resume-builder', name: 'Resume Builder', tagline: 'Design a resume in 6 looks, with a live preview. PDF and Word.', group: 'Create and share' },
  { slug: 'image-converter', name: 'Image Converter & Compressor', tagline: 'Convert to JPG, PNG or WebP, resize and shrink many images at once.', group: 'Documents and images' },
  { slug: 'youtube-thumbnail-downloader', name: 'YouTube Thumbnail Downloader', tagline: 'Download any YouTube video thumbnail in full HD.', group: 'Create and share' },
  { slug: 'background-remover', name: 'Background Remover', tagline: 'Remove the background from any photo in one click, free.', group: 'Documents and images' },
  { slug: 'voice-to-text', name: 'Voice to Text Converter', tagline: 'Turn voice notes, audio and video into text, free.', group: 'Everyday' },
  { slug: 'passport-photo-maker', name: 'Passport Size Photo Maker', tagline: 'Indian passport, PAN and visa photos, plus a print sheet.', group: 'Documents and images' },
  { slug: 'internet-speed-test', name: 'Internet Speed Test', tagline: 'Check download, upload, ping and jitter in about 30 seconds.', group: 'Everyday' },
  { slug: 'bmi-calorie-calculator', name: 'BMI & Calorie Calculator', tagline: 'BMI with Indian cut-offs, daily calories and water.', group: 'Everyday' },
  { slug: 'password-generator', name: 'Password Generator & Checker', tagline: 'Strong passwords, passphrases and PINs. Never sent anywhere.', group: 'Everyday' },
] as const;
