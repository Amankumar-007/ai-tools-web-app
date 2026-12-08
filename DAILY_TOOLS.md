# Daily Tools (`/tools`)

67 everyday tools in three kinds:

- **On your device (no sign-in, unlimited)**: files and numbers are processed in the browser and never uploaded. Ten of these are **on-device AI** tools: an open AI model downloads once from Hugging Face and runs in the visitor's browser.
- **Online**: needs the network. The LinkedIn and X (Twitter) video downloaders, Internet Speed Test and What Is My IP need no account; the URL Shortener needs a free sign-in.
- **AI tools (free account)**: each run counts as one "AI tool run" from the daily allowance.

| Kind | Tools |
| --- | --- |
| **On-device AI** (Transformers.js, December 2026) | Background Remover, Blur Background, Profile Picture Maker, AI Image Upscaler, Image to Text (OCR), Alt Text & Image Caption Generator, Voice to Text, Subtitle Generator (SRT/VTT), Text Summarizer, Review Sentiment Analyzer |
| **December 2026 batch** (on-device) | Income Tax Calculator (FY 2026-27, new vs old), CTC to In-hand Salary, FD & RD, JSON Formatter, Base64 & URL Encoder, Diff Checker, Color Picker, Passport Size Photo Maker, Signature Maker, Barcode Generator (EAN-13/UPC-A), Fancy Text Generator, Typing Speed Test, Spin the Wheel, Online Timer / Stopwatch / Pomodoro |
| **December 2026 batch** (online) | Internet Speed Test (browser to Cloudflare `speed.cloudflare.com`), What Is My IP (`GET /api/my-ip`, Vercel headers, nothing stored), URL Shortener (`/api/short-links` + `/s/[code]`, sign-in, needs `supabase-short-links.sql`) |
| **December 2026 batch** (AI) | YouTube Title & Description Generator, Business Name Generator, Instagram Bio Generator |
| On-device, **new** | PDF Converter (PDF to Word, Excel, text, Markdown, HTML, images), PDF Toolkit (merge, split, delete, rotate, reorder, images to PDF), Favicon Generator (.ico, PNGs, manifest, HTML, ZIP), Image Converter & Compressor, QR Code Generator (UPI, WhatsApp, Wi-Fi, contact, link...), YouTube Thumbnail Downloader, GST Invoice Generator (PDF with UPI QR), Day Planner (time-blocks a to-do list, exports `.ics`) |
| Online, **new** | LinkedIn Video Downloader and X (Twitter) Video Downloader (public posts, MP4, straight from each platform's CDN) |
| Resume, **new** | Resume Builder (6 designs, live preview, PDF + Word), Resume Keyword Matcher (on-device), Cover Letter Writer and Resume Bullet Improver (AI) |
| AI, **new** | Content Calendar Planner, LinkedIn Post Writer, LinkedIn Profile Optimizer, Cover Letter Writer, Resume Bullet Improver |
| On-device (original) | EMI, SIP & investment, GST, percentage & discount, bill splitter, BMI & calorie, age & date, unit converter, password generator, text toolkit |
| AI (original) | Email writer, reply assistant, rewrite & grammar fixer, translator, letter writer, caption writer, meal, workout, trip and study planners |

The original 20 are kept below the new ones. To remove any tool, delete its entry in `registry.ts` / `registry-media.ts`
(and its `ToolBody.tsx` mapping, or its `AI_SPECS` / `TOOLS` entry); the hub, pages, sitemap and launcher follow the registry.

## What makes them different (all implemented, nothing aspirational)

- **Your files never leave your device** for PDF, image, favicon, QR and invoice tools (pdf.js, pdf-lib, canvas, JSZip in the browser).
- **PDF to Word/Excel rebuilds structure**: headings by font size, paragraphs by line gaps, bullets, real tables (as Word tables / Excel columns with real numbers), running headers/footers and page numbers removed. Scanned PDFs are detected and the user is told OCR is needed.
- **Favicon pack from any image**: `favicon.ico` with several sizes, PNGs (16 to 512), Apple touch icon, Android icons, `site.webmanifest`, the HTML to paste, and a ZIP.
- **Resume Builder**: one layout engine (`resume/render.ts`) draws six designs as a real text PDF with clickable links; the live preview is that same PDF drawn by pdf.js, so what you see is what downloads. Word export (`resume/docx.ts`) keeps every script. Saved only in the browser.
- **Resume Keyword Matcher**: compares a job post with a resume (weighted by repetition, light stemming, phrases). Plain word matching, labelled as such, never called an ATS score.
- **GST invoices**: integer-paise maths per line, CGST = SGST, IGST between states, GSTIN checksum, UPI scan-to-pay QR.
- **Day Planner**: fixed-time tasks first, the rest by priority, lunch and breaks, never silently drops a task, `.ics` export.
- **12 output languages for every AI tool**, including Hinglish (`src/lib/daily-tools/languages.ts`).
- **India-first**: rupees, lakh/crore grouping, GST, UPI, Indian BMI cut-offs, Indian letter formats.
- **Refine in one click** with version stepping; **"Send to..."** passes a result to another tool.
- **Private**: history, saved groups and launcher recents live only in the browser.
- **Ctrl/Cmd+K** (or `/`) opens a launcher to jump to any tool.
- Every tool has a brand-coloured logo tile (real LinkedIn / YouTube / PDF logos), shown on the hub, the featured row, the launcher and the tool page.

## Where things are

| What | Where |
| --- | --- |
| The list of tools, SEO copy, FAQs, colours, featured list | `src/lib/daily-tools/registry.ts` (original 20 + merge), `registry-media.ts`, `registry-career.ts`, `registry-extra.ts` and `registry-ai.ts` (December 2026 batches; these get the "New" badge) |
| Search/AI-answer layer (JSON-LD, key facts, FAQs, llms.txt text); guide in `SEO.md` | `src/lib/daily-tools/seo.ts`, `src/app/{sitemap,robots}.ts`, `src/app/llms.txt/`, `src/app/llms-full.txt/`, share cards in `src/app/og/tools/` |
| Client-safe categories vs server-only hub data (keeps long text out of the browser) | `src/lib/daily-tools/categories.ts`, `hub-data.ts` |
| The long-form guide under each tool (how it works, worked example, tips) and the links to it from the home page and footer | `src/lib/daily-tools/guides*.ts`, `src/components/daily-tools/ToolGuide.tsx`, `RelatedTools.tsx`, `src/lib/daily-tools/featured-links.ts`, `src/components/DailyToolsSection.tsx` |
| Calculator maths (pure, unit-tested) | `src/lib/daily-tools/calc/*.ts` |
| PDF engine (layout detection, writers, merge/split) | `src/lib/daily-tools/pdf/{pipeline,layout,writers,tools}.ts` |
| Favicon, image resize, QR, YouTube, planner, invoice (+PDF) | `src/lib/daily-tools/{image/*,qr,youtube,planner,invoice,invoice-pdf}.ts` |
| LinkedIn URL + page parsing | `src/lib/daily-tools/linkedin.ts`; server lookup in `src/app/api/linkedin-video/route.ts` |
| X (Twitter) URL + post parsing | `src/lib/daily-tools/xvideo.ts`; server lookup in `src/app/api/x-video/route.ts`. Shared UI: `local/SocialVideoDownloader.tsx` |
| Resume model, PDF, Word, keywords | `src/lib/daily-tools/resume/{model,render,docx,keywords}.ts`; UI `local/ResumeBuilder.tsx`, `local/ResumeKeywordMatcher.tsx`; registry in `registry-career.ts` |
| AI tool forms / prompts (prompts never reach the browser) | `src/lib/daily-tools/ai/forms.ts`, `ai/prompts.ts` |
| AI API | `POST /api/daily-tools/run`, wrapped in `withQuota('tool')` |
| Provider fallback (Gemini, then OpenRouter) | `src/lib/ai/complete.ts` |
| UI | `src/components/daily-tools/` (`ToolsHub.tsx`, `ToolBody.tsx`, `icons.tsx`, `local/*.tsx`, `AiToolRunner.tsx`, `ToolLauncher.tsx`) |
| Pages | `src/app/(routes)/tools/page.tsx` and `tools/[slug]/page.tsx` |

## December 2026 batch: notes

- **Tax and salary** (`calc/tax.ts`, `calc/salary.ts`): FY 2026-27 rules (new regime slabs 4/8/12/16/20/24 lakh, ₹75,000 standard deduction, 87A rebate to ₹12 lakh with marginal relief, surcharge with marginal relief, 25% surcharge cap in the new regime, 4% cess). Update `TAX_YEAR_LABEL`, the slabs and the copy in `registry-extra.ts` / `guides-new.ts` after each Budget.
- **FD/RD** (`calc/deposit.ts`): quarterly compounding; RD compounds each instalment for the months it stays deposited.
- **Speed test** (`local/SpeedTest.tsx`): talks to Cloudflare's public speed endpoints from the browser, so `https://speed.cloudflare.com` is in CSP `connect-src`. If Cloudflare changes or rate-limits those endpoints, the test shows an error.
- **What Is My IP**: reads `x-vercel-forwarded-for` and the `x-vercel-ip-*` geo headers through `rawClientIp()` in `lib/security/ip.ts` (trusted only on Vercel or with `TRUST_PROXY_HEADERS=1`; shows "Not available here" in local dev).
- **URL Shortener**: run `supabase-short-links.sql` once and make sure `SUPABASE_SERVICE_ROLE_KEY` is set; until then the API answers 503 and the page says so. Targets are validated in `lib/daily-tools/shortlink.ts` (http/https only, no credentials, IP literals, local hosts, custom ports, other shorteners or our own `/s/` links). `/s/` is disallowed in robots and sends `X-Robots-Tag: noindex`; redirects are 302 so a disabled link stops at once. Take a link down with `update short_links set disabled = true where code = '...'`. Rate limit: policy `short-links` in `lib/security/policies.ts`; max 500 links per user.

## On-device AI tools: how they work

- **Library**: `@huggingface/transformers` (Transformers.js v4) with ONNX Runtime Web. All models run in ONE module Web Worker,
  `src/lib/daily-tools/ml/ml.worker.ts`, so the page stays responsive and a model loaded by one tool is reused by the next.
  Client side: `components/daily-tools/ml/useMl.ts` (shared worker, progress, friendly errors, Stop), `ModelStatus.tsx`
  (download bar, elapsed time, model name and licence), `media.ts` (image/audio helpers). Message types: `ml/protocol.ts`.
- **Models** (`ml/models.ts`; only MIT or Apache-2.0, so commercial use is fine):

  | Model | Tools | Download (once, then cached) |
  | --- | --- | --- |
  | ORMBG (`onnx-community/ormbg-ONNX`) | Background Remover, Blur Background, Profile Picture Maker | ~44 MB (8-bit, processor) or ~88 MB (fp16, GPU) |
  | Swin2SR lightweight ×2 | Image Upscaler | ~8 MB |
  | Florence-2 base | Image to Text, Alt Text & Caption | ~230 MB (processor) or ~360 MB (GPU) |
  | Whisper base | Voice to Text, Subtitle Generator | ~77 MB |
  | DistilBART CNN 6-6 | Text Summarizer | ~285 MB |
  | DistilBERT SST-2 | Sentiment Analyzer | ~68 MB |

  Avoid non-commercial models (briaai RMBG, MMS-TTS, NLLB are CC-BY-NC). MODNet was tried and dropped: poor on dark-on-dark portraits.
- **Devices**: image models use WebGPU when the browser offers it (ORMBG and Florence need the `shader-f16` feature), else
  WebAssembly. Text and speech stay on WebAssembly with 8-bit weights. A failed GPU load falls back to WebAssembly.
  Without COOP/COEP headers WebAssembly runs single-threaded (we do not set them: they would block third-party embeds).
- **Runtime files are self-hosted**: `scripts/copy-ort-wasm.cjs` copies the ONNX Runtime `.wasm`/`.mjs` into `public/ort/`
  (gitignored) on `predev`/`prebuild`; the worker sets `env.useWasmCache = false` so no `blob:` script is needed.
  CSP: `script-src 'wasm-unsafe-eval'`, `connect-src https://huggingface.co https://*.huggingface.co https://*.hf.co`,
  `media-src 'self' blob:` (subtitle preview).
- **Measured on a mid-range laptop (2026-12-08)**: background removal ~5 s on GPU, ~30 s on processor; OCR of a dense
  screenshot ~11 s on GPU (over 2 minutes on processor, so the page shows a "can take a few minutes" hint); captions ~15 s;
  22 s of speech transcribed in ~7 s; upscaling ~6 s per 256 px tile on GPU (inputs fitted to 800 px, so up to ~16 tiles).
- **Limits to keep honest**: OCR and captions are English/Latin-script only; Whisper base is strong in English, fair in Hindi,
  rough in other Indian languages; summariser and sentiment are English only; sentiment is binary (low confidence = "mixed").

## LinkedIn Video Downloader: how it works and its limits

The browser sends the post link to `/api/linkedin-video` (2 KB body, rate limited: 4/min, 25/day anonymous). The server only
accepts `linkedin.com` links (and `lnkd.in`, whose redirects it follows manually, validating every hop), fetches the public
post page with no cookies, and reads the video links LinkedIn puts in the page. It returns only `*.licdn.com` media URLs. The
browser then downloads the MP4 **directly from LinkedIn's CDN**; no video passes through this server.

- Works only for **public posts with a natively uploaded video**. Private, deleted, image-only and externally hosted videos are explained, not faked.
- It depends on LinkedIn's page markup and on LinkedIn answering the server. LinkedIn may change the markup or block datacentre IPs; then the tool shows a clear message. Re-test after any LinkedIn change and after deploying to a new host.
- Downloading is for the user's own content or content they have permission to save; the page says so.

## X (Twitter) Video Downloader: how it works and its limits

The server calls only X's fixed public embed endpoint (`cdn.syndication.twimg.com/tweet-result`, the one X's own embedded posts use). The pasted link supplies nothing but a numeric post id, so no other address can ever be requested. No login, no cookies. Only `video.twimg.com` / `pbs.twimg.com` addresses are returned and the browser downloads the MP4 straight from X (limits: 4/min and 25/day per anonymous IP).

- Works for **public posts with a video or GIF**. Private, protected, deleted and hidden posts, and videos that belong to a quoted or reposted post, are explained, not faked.
- It depends on X keeping that embed endpoint public. If X changes or restricts it, the tool shows a clear message: re-test after any X change.
- Quality labels are the real heights (for example 720p, 360p, 270p).

## Instagram and Facebook: deliberately NOT included

Instagram and Facebook return a login page, not the video, to a logged-out server. The only ways to get the file are logging in with an account, using spoofed browser tokens against private endpoints, or paying a third-party scraping service. All three break the platforms' terms or put someone's account at risk, so no downloader was built. For your own content, use the platform's own download / archive options.

## Security model of the AI route

The browser can only pick a tool, fill that tool's form and optionally choose one of nine fixed refine instructions.
Everything is re-validated on the server (unknown fields dropped, option values and lengths enforced, control characters refused),
and the prompt is built on the server, so the endpoint cannot be used as a general chatbot. User text is placed inside
`<input>` tags that it cannot close, and the instructions say tag contents are data. Sign-in is required, the daily quota is
metered per person (refunded on any failure), and requests are rate limited and count toward the site-wide AI budget.

## Provider keys and capacity (important)

AI tools use `GEMINI_API_KEY` first (`gemini-2.5-flash`), then `OPENROUTER_API_KEY`. Free tiers are small: Gemini's free
allowance is a few hundred requests a day and OpenRouter's free models are capped at 50 a day for the whole key. A short or
cut-off answer is rejected per tool (`minChars`) and the next provider is tried; if every provider fails the user gets a calm
"busy" message and **is not charged a run**. Before you promote the tools, put a billing-enabled Gemini key (or OpenRouter credits) behind them.

## Known limits (be honest on the site and in support)

- PDF to Word/Excel is built from text positions: complex layouts, columns and images need tidying. No OCR for scanned PDFs.
- The invoice PDF uses the built-in Helvetica font, so it prints `Rs.` and Latin letters only. No IRN / e-way bill, and GSTINs are checksum-checked, not looked up in the GST registry.
- Image Converter cannot read HEIC (browsers cannot); it says so.
- Animated GIFs become still images.
- Resume PDF designs use standard fonts: English and Western letters only (other characters show as "?" and the page warns); the Word download keeps every script. The two-column Sidebar design is read less reliably by some job-portal parsers.
- Resume Keyword Matcher is a word check, not a real ATS score.

## Add another tool

1. **On-device**: put the logic in `src/lib/daily-tools/yourtool.ts` (pure, unit-tested), build `components/daily-tools/local/YourTool.tsx`,
   map it in `ToolBody.tsx` (dynamic import), add an entry (icon, colour in `COLORS`) to `registry-media.ts` or `registry.ts` with `kind: 'local'`.
2. **AI**: add a form in `ai/forms.ts` (`AI_SPECS`), a prompt in `ai/prompts.ts` (`TOOLS`, with `minChars`), and a registry entry with `kind: 'ai'`.
   The runner, API, hub, sitemap and launcher pick it up automatically. Make sure every `required` field has an example.
3. If a tool fetches from a third-party host in the browser, add that host to `connect-src` in `next.config.ts`.

Keep claims on the page true: the registry copy is what visitors and search engines read.
