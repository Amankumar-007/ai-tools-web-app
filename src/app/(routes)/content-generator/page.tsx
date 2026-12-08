"use client"
import { useState } from "react"
import { Check, Copy, History, Loader2, MessageSquare, Plus, Sparkles, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { generateContentWithGemini } from "@/lib/contentGenerator"
import { escapeHtml } from "@/lib/security/html"
import ToolPageNavbar from "@/components/ToolPageNavbar"
import {
  chipClass, gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface,
} from "@/components/ui/page-chrome"

interface HistoryItem {
  id: string
  input: string
  output: string
  timestamp: Date
}

const EXAMPLES = [
  "A blog intro about remote work productivity",
  "Product description for a reusable water bottle",
  "LinkedIn post announcing our new AI feature",
  "Rewrite: our app helps people save money easily",
]

/** Turns the model's light markdown into safe HTML (input is escaped first). */
function renderContent(text: string) {
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-zinc-900 dark:text-zinc-50">$1</strong>')
    .replace(/^## (.*$)/gm, '<h2 class="mt-8 mb-3 border-b border-zinc-200 pb-2 text-xl font-semibold tracking-tight text-zinc-900 first:mt-0 dark:border-white/10 dark:text-zinc-50">$1</h2>')
    .replace(/^### (.*$)/gm, '<h3 class="mt-6 mb-2 text-lg font-semibold text-orange-600 dark:text-orange-400">$1</h3>')
    .replace(/^\d+\.\s(.*$)/gm, '<span class="my-2 flex items-start gap-3"><span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500"></span><span>$1</span></span>')
    .replace(/\n/g, '<br>')
}

function formatTimeAgo(date: Date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function ContentGeneratorPage() {
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [copied, setCopied] = useState(false)

  const handleGenerate = async () => {
    if (!input.trim() || loading) return
    setLoading(true)
    setResult(null)
    try {
      const optimized = await generateContentWithGemini(input)
      setResult(optimized)
      setHistory((prev) => [{ id: Date.now().toString(), input: input.trim(), output: optimized, timestamp: new Date() }, ...prev])
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Something went wrong. Try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleNewChat = () => { setInput(""); setResult(null) }

  const copyResult = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result)
      setCopied(true)
      toast.success("Copied to clipboard")
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.")
    }
  }

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      <main className="relative mx-auto max-w-6xl px-5 pb-24 pt-32 sm:pt-36">
        <header className="mx-auto max-w-3xl text-center">
          <HeroPill>Content generator · powered by Gemini</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Turn rough notes into <span className={gradientText}>polished content.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Paste a topic or a rough draft. The generator rewrites it for clarity and impact, ready for a blog, a post, or a product page.
          </p>
        </header>

        <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0">
            <section aria-label="Your text" className={`${surface} p-2`}>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleGenerate() }
                }}
                placeholder="Enter a topic or paste rough text to improve…"
                aria-label="Text to optimize"
                className="min-h-[160px] w-full resize-y rounded-2xl bg-transparent p-4 text-[15px] leading-relaxed text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-3 pb-1 pt-3 dark:border-white/[0.06]">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  <kbd className="rounded border border-zinc-200 px-1 font-sans dark:border-white/10">Enter</kbd> to generate · <kbd className="rounded border border-zinc-200 px-1 font-sans dark:border-white/10">Shift</kbd>+<kbd className="rounded border border-zinc-200 px-1 font-sans dark:border-white/10">Enter</kbd> for a new line
                </p>
                <button type="button" onClick={handleGenerate} disabled={!input.trim() || loading} className={primaryButton}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                  {loading ? "Generating…" : "Optimize"}
                </button>
              </div>
            </section>

            {!result && !loading && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Try an example</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {EXAMPLES.map((example) => (
                    <button key={example} type="button" onClick={() => setInput(example)} className={chipClass(false)}>
                      <Sparkles className="h-3.5 w-3.5 text-orange-500" /> {example}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className={`${surface} mt-6 p-6 sm:p-8`} aria-live="polite">
                <div className="flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-300">
                  <Loader2 className="h-4 w-4 animate-spin text-orange-500" /> Writing your content…
                </div>
                <div className="mt-6 space-y-3 animate-pulse">
                  {["w-2/3", "w-full", "w-11/12", "w-full", "w-4/5"].map((width, i) => (
                    <div key={i} className={`h-3.5 rounded-full bg-zinc-200 dark:bg-white/[0.06] ${width}`} />
                  ))}
                </div>
              </div>
            )}

            {result && (
              <section aria-label="Generated content" className={`${surface} mt-6 overflow-hidden`}>
                <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3 dark:border-white/[0.06] sm:px-6">
                  <span className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" /> Generated content
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={handleNewChat} className={secondaryButton}><Plus className="h-4 w-4" /> New</button>
                    <button type="button" onClick={copyResult} className={secondaryButton}>
                      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <div
                  className="px-5 py-6 text-[15px] leading-[1.8] text-zinc-700 dark:text-zinc-300 sm:px-8 sm:py-8"
                  dangerouslySetInnerHTML={{ __html: renderContent(result) }}
                />
              </section>
            )}
          </div>

          <aside aria-label="History" className="lg:sticky lg:top-24 lg:self-start">
            <div className={`${surface} p-4`}>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold"><History className="h-4 w-4 text-zinc-400" /> History</h2>
                <button type="button" onClick={handleNewChat} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"><Plus className="h-3.5 w-3.5" /> New</button>
              </div>
              {history.length === 0 ? (
                <div className="py-8 text-center text-zinc-500 dark:text-zinc-400">
                  <MessageSquare className="mx-auto mb-2 h-6 w-6 opacity-50" />
                  <p className="text-sm">No history yet</p>
                  <p className="mt-1 text-xs">Results from this visit show up here.</p>
                </div>
              ) : (
                <ul className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto">
                  {history.map((item) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => { setInput(item.input); setResult(item.output) }} className="w-full rounded-xl border border-transparent p-2.5 text-left transition-colors hover:border-zinc-200 hover:bg-zinc-50 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.04]">
                        <p className="line-clamp-2 text-sm text-zinc-700 dark:text-zinc-300">{item.input}</p>
                        <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">{formatTimeAgo(item.timestamp)}</p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
