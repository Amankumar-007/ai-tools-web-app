<div align="center">

<a href="https://www.tomatoai.in">
  <img src="docs/readme/banner.svg" alt="TomatoAI: Everything AI. Without the 47 open tabs." width="100%" />
</a>

<h3>🍅 One ripe little website for every AI thing you do.</h3>

<p>
  Chat with every top model · discover <b>446 AI tools</b> · use <b>201 free daily tools</b> that run right in your browser
</p>

<p>
  <a href="https://www.tomatoai.in"><img alt="Live site" src="https://img.shields.io/badge/live-tomatoai.in-f97316?style=for-the-badge&logo=vercel&logoColor=white" /></a>
  <a href="https://www.tomatoai.in/tools"><img alt="Daily tools" src="https://img.shields.io/badge/daily_tools-201-f43f5e?style=for-the-badge" /></a>
  <a href="https://www.tomatoai.in/ai-tools"><img alt="AI tools" src="https://img.shields.io/badge/AI_tools-446-8b5cf6?style=for-the-badge" /></a>
</p>

<p>
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=nextdotjs" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind-v4-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-auth_+_db-3ecf8e?style=flat-square&logo=supabase&logoColor=white" />
  <img alt="Made in India" src="https://img.shields.io/badge/made_in-India_🇮🇳-ff9933?style=flat-square" />
</p>

<a href="#-whats-inside">What's inside</a> ·
<a href="#-take-a-peek">Screenshots</a> ·
<a href="#-quick-start">Quick start</a> ·
<a href="#-how-its-built">How it's built</a> ·
<a href="#-project-map">Project map</a>

</div>

---

## 🍅 Why a tomato?

Because the internet's AI tools are scattered across a hundred tabs, and you only have one brain.
**TomatoAI** squeezes them into one place: a chat that talks to every top model, a hand-checked
directory of AI tools, and a toolbox of everyday helpers (PDFs, GST invoices, QR codes, resumes)
that work **for free, without sign-up, and mostly without your files ever leaving your device.**

> **The vibe:** fast like a tab switch, friendly like a chai break, and built with people in India in mind
> (₹ prices, GST, UPI, Indian number formats, Hindi and Hinglish).

---

## ✨ What's inside

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>💬 TomatoAI Chat</h3>
      Talk to ChatGPT, Claude, Gemini, DeepSeek, Grok, Perplexity, Llama and Mistral from one box.
      Smart routing picks a good model for you, replies stream in live, and you get voice typing,
      read-aloud and image generation built in.
      <br/><br/><code>/tomato-ai</code>
    </td>
    <td width="50%" valign="top">
      <h3>🧰 201 Daily Tools</h3>
      PDF toolkit, GST calculator and invoices with UPI QR, resume builder, QR codes,
      background remover, salary and tax calculators, downloaders, writers… Open them in
      <b>Chrome-style tabs</b> and switch without losing your work.
      <br/><br/><code>/tools</code>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🧭 AI Tools Directory</h3>
      446 AI tools across 70 categories, with pricing, features, honest write-ups,
      side-by-side comparison and "is it free?" answers. Dead products get flagged, not hidden.
      <br/><br/><code>/ai-tools</code>
    </td>
    <td width="50%" valign="top">
      <h3>🧠 On-device AI</h3>
      Ten tools (background removal, upscaling, voice to text, captions…) run AI models
      <b>inside your browser</b> with Transformers.js. No upload, no account, no limits.
      <br/><br/><code>/tools?cat=on-device-ai</code>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⌨️ Ctrl + K Launcher</h3>
      Press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> (or <kbd>/</kbd>) anywhere to jump to any tool or page.
      It forgives typos: <code>pswd</code> finds the Password Generator, <code>gst</code> finds GST.
    </td>
    <td width="50%" valign="top">
      <h3>🌱 And more</h3>
      Prompt library, n8n workflow templates, AI roadmaps, resume analyzer, trending AI videos,
      a community feed at <code>/explore</code>, light and dark themes, and a 404 page that guesses what you meant.
    </td>
  </tr>
</table>

---

## 👀 Take a peek

<div align="center">
  <img src="docs/readme/home.webp" alt="TomatoAI homepage in dark mode" width="100%" />
  <sub><b>Home:</b> one search box, every model</sub>
</div>

<br/>

<table>
  <tr>
    <td width="50%"><img src="docs/readme/daily-tools.webp" alt="The 201 daily tools hub" /><div align="center"><sub><b>Daily tools:</b> 201 of them, free</sub></div></td>
    <td width="50%"><img src="docs/readme/tool-tabs.webp" alt="Daily tools open in Chrome-style tabs" /><div align="center"><sub><b>Tool tabs:</b> keep several tools open at once</sub></div></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/readme/ai-tools.webp" alt="The AI tools directory" /><div align="center"><sub><b>AI tools directory:</b> find the right tool for the job</sub></div></td>
  </tr>
</table>

---

## 🚀 Quick start

> **You'll need:** Node.js 20+ and npm. A Supabase project and an AI key (OpenRouter or Gemini) unlock the
> signed-in and AI features; most daily tools work without any keys at all.

```bash
# 1. Grab the code
git clone https://github.com/Amankumar-007/ai-tools-web-app.git
cd ai-tools-web-app

# 2. Install
npm install

# 3. Add your keys (see the table below)
cp .env.example .env.local

# 4. Cook 🍳
npm run dev          # → http://localhost:3000
```

<details>
<summary><b>🔑 Environment variables</b> (click to open)</summary>

<br/>

Put these in `.env.local` on your machine and in your host's environment settings. **Never commit real values.**
The full walkthrough lives in [`SETUP.md`](SETUP.md).

| Group | Variables | What they do |
|---|---|---|
| 🌐 Site | `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_BASE_URL`, `ALLOWED_ORIGINS` | Canonical address and allowed origins |
| 🗄️ Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` | Sign-in, database, community feed |
| 🤖 AI | `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY` | Chat, AI tools and image generation |
| 🚦 Limits | `PLAN_*_PER_DAY`, `AI_GLOBAL_DAILY_CAP`, `RL_SCALE`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Daily quotas and rate limiting |
| 💳 Billing | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `BILLING_CURRENCY` | Razorpay payments for paid plans |
| 🛡️ Admin & ops | `ADMIN_*`, `CRON_SECRET`, `TRUST_PROXY_HEADERS`, `GROWTH_DISABLED` | Admin access, scheduled jobs, proxy trust |

Then run the SQL files (`supabase-schema.sql` first, then the others) in the Supabase SQL editor, in the order
[`SETUP.md`](SETUP.md) lists.

</details>

<details>
<summary><b>📜 Scripts</b></summary>

<br/>

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` | Production build (on low-memory machines: `NODE_OPTIONS=--max-old-space-size=4096`) |
| `npm start` | Serve the production build |
| `npm run lint` | Lint the code |
| `npm run logos` | Download and self-host AI tool logos |
| `npm run refresh:ai-videos` | Refresh the trending AI videos list |
| `npm run seo:indexnow` | Ping IndexNow with changed pages |

</details>

---

## 🏗️ How it's built

```mermaid
flowchart LR
    U([🙋 You]) --> N[Next.js 15 app<br/>on Vercel]
    N -->|static pages| E[(Edge cache)]
    N -->|sign-in, data| S[(Supabase)]
    N -->|chat & AI tools| R{Model router}
    R --> OR[OpenRouter<br/>GPT · Claude · Llama · …]
    R --> G[Gemini]
    N -->|paid plans| P[Razorpay]
    N -->|rate limits| UP[(Upstash Redis)]
    U -. on-device AI .-> T[Transformers.js<br/>in your browser]
```

| Layer | Tech |
|---|---|
| **Framework** | Next.js 15.5 (App Router, static pre-rendering), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, framer-motion, lucide icons, light and dark themes |
| **Data & auth** | Supabase (Postgres, auth, row-level security) |
| **AI** | OpenRouter and Gemini on the server, Transformers.js (ONNX) in the browser |
| **Files** | pdf-lib, pdf.js, mammoth, jszip: documents are processed on your device |
| **Payments** | Razorpay prepaid orders with a webhook safety net |
| **Hosting** | Vercel |

### 🏎️ Fast on purpose

- Every tool and directory page is **pre-rendered** and served from the edge cache.
- The stylesheet is **inlined** into each page, so phones don't wait for a second download.
- Big lists render a first slice and load the rest on demand.
- On a throttled phone (Slow 4G, 4× slower CPU), the main content appears in about **1.3 s** on the homepage and `/tools`.

### 🔎 Built to be found

Structured data on every page, server-rendered headings, hand-written titles for high-value searches,
a full sitemap, `llms.txt` and IndexNow. See [`SEO.md`](SEO.md).

---

## 🗺️ Project map

```text
ai-tools-web-app/
├── public/
│   └── data/ai-tools.json        # 🧭 the AI tools directory (446 tools)
├── src/
│   ├── app/
│   │   ├── page.tsx              # 🏠 homepage
│   │   └── (routes)/
│   │       ├── tomato-ai/        # 💬 chat
│   │       ├── tools/            # 🧰 daily tools (+ tabs workspace layout)
│   │       ├── ai-tools/         # 🧭 directory, detail pages, compare
│   │       └── …                 # prompts, roadmap, explore, pricing, etc.
│   ├── components/
│   │   └── daily-tools/          # tool engine, Ctrl+K launcher, tab bar
│   ├── lib/
│   │   └── daily-tools/          # tool registry, SEO helpers, guides
│   └── data/tool-content.ts      # ✍️ hand-written AI tool reviews
├── scripts/                      # logos, videos, IndexNow, setup helpers
├── supabase-*.sql                # database schema and policies
└── docs/readme/                  # the pictures you're looking at
```

### ➕ Add a daily tool in 3 steps

1. Add an entry to the registry in `src/lib/daily-tools/` (name, slug, category, icon, FAQs).
2. Build its UI with the shared engine in `src/components/daily-tools/engine/`.
3. Done: it gets its own page, SEO, share image, launcher entry and a spot in the tabs. 🎉

More detail in [`DAILY_TOOLS.md`](DAILY_TOOLS.md).

---

## 📚 More docs

| File | Read it for |
|---|---|
| [`SETUP.md`](SETUP.md) | Supabase, hosting and service setup, step by step |
| [`DAILY_TOOLS.md`](DAILY_TOOLS.md) | How the daily tools are put together |
| [`GROWTH.md`](GROWTH.md) | Plans, limits, referrals and billing |
| [`SEO.md`](SEO.md) | Search, structured data and indexing |
| [`SECURITY.md`](SECURITY.md) | Security model and hardening notes |

---

<div align="center">

### 🍅 Made with too much chai in India

If TomatoAI saved you a few tabs, give the repo a ⭐. It makes the tomato very happy.

<sub><a href="https://www.tomatoai.in">tomatoai.in</a> · built by <a href="https://github.com/Amankumar-007">@Amankumar-007</a></sub>

</div>
