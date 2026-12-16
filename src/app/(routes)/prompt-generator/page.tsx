"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePageRouter } from "@/components/PageTransition";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowRight, Check, Copy, Download, Lightbulb, Loader2, MessageSquare, RefreshCcw, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { postAiTool } from "@/lib/ai-tool-request";
import { fillBlanks, MAX_IDEA_CHARS, PROMPT_DETAIL, PROMPT_REFINEMENTS, PROMPT_TARGETS, type OptimizedPrompt, type PromptDetail, type PromptRefinement, type PromptTarget } from "@/lib/ai/prompt-model";
import { useDraft } from "@/lib/use-draft";
import { getCurrentUser, signOut } from "@/lib/supabase";
import AiToolNotice from "@/components/AiToolNotice";
import MainNavbar from "@/components/MainNavbar";
import { chipClass, fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";

type Mode = "create" | "improve";

const IDEAS: Record<Mode, string[]> = {
  create: [
    "Plan a 5-day Kerala trip on a budget for a family of four",
    "Reply politely to an angry customer whose order is late",
    "Explain a school science topic with a story and a quiz",
    "Review my Python code for bugs and speed",
  ],
  improve: ["write a blog post about coffee", "make me a marketing plan", "summarize this article and make it good"],
};
const keys = <T extends object>(options: T) => Object.keys(options) as Array<keyof T>;

export default function PromptGeneratorPage() {
  const router = usePageRouter();
  const [user, setUser] = useState<any>(null);
  const [mode, setMode] = useState<Mode>("create");
  const [idea, setIdea] = useDraft("tomato_prompt_idea");
  const [target, setTarget] = useState<PromptTarget>("any");
  const [detail, setDetail] = useState<PromptDetail>("balanced");
  const [busy, setBusy] = useState<"new" | PromptRefinement | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [versions, setVersions] = useState<OptimizedPrompt[]>([]);
  const [shown, setShown] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => { getCurrentUser().then(setUser).catch(() => {}); }, []);
  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    const box = textareaRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 420)}px`;
  }, [idea]);

  const result = versions[shown];
  const finalPrompt = useMemo(() => (result ? fillBlanks(result.prompt, values) : ""), [result, values]);
  const emptyBlanks = result ? result.blanks.filter((blank) => !values[blank.name]?.trim()).length : 0;

  async function generate(refine?: PromptRefinement) {
    if (busy || (!refine && !idea.trim())) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(refine ?? "new");
    setError(null);
    try {
      const next = await postAiTool<OptimizedPrompt>("/api/generate-prompt", refine && result
        ? { idea: result.prompt, mode: "improve", target, detail, refine }
        : { idea, mode, target, detail }, controller.signal);
      const list = refine ? [...versions, next] : [next];
      setVersions(list);
      setShown(list.length - 1);
      if (!refine) { setValues({}); setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause);
    } finally {
      if (request.current === controller) { request.current = null; setBusy(null); }
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(finalPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([finalPrompt], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${result!.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "prompt"}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // The chat picks this up when it opens (the same way the home page hands over a question).
  function tryInChat() {
    try { localStorage.setItem("pending_prompt", finalPrompt); } catch { /* storage blocked: the chat opens empty */ }
    router.push("/tomato-ai");
  }

  const label = "text-xs font-medium text-zinc-500 dark:text-zinc-400";

  return (
    <div className={pageShell}>
      <MainNavbar
        user={user}
        onSignOut={async () => { await signOut(); setUser(null); router.push("/"); }}
        onProtectedLink={(event: React.MouseEvent) => { if (!user) { event.preventDefault(); router.push("/login"); } }}
      />
      <PageBackdrop height={680} />

      <main className="relative mx-auto max-w-4xl px-5 pb-24 pt-32 sm:pt-36">
        <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <HeroPill>AI prompt optimizer</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Turn an idea into the <span className={`${gradientText} sm:whitespace-nowrap`}>perfect prompt.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Describe what you want, or paste a prompt that gives weak results. Get one that is ready to use in the AI you choose.
          </p>
        </motion.header>

        <section className={`${surface} relative z-30 mt-10 p-4 shadow-[0_24px_70px_-35px_rgba(0,0,0,0.25)] sm:p-6 dark:shadow-none`} aria-label="Describe your prompt">
          <div className="flex gap-2" role="group" aria-label="What to do">
            <button type="button" aria-pressed={mode === "create"} onClick={() => setMode("create")} className={chipClass(mode === "create")}><Zap className="h-3.5 w-3.5" aria-hidden /> Create from an idea</button>
            <button type="button" aria-pressed={mode === "improve"} onClick={() => setMode("improve")} className={chipClass(mode === "improve")}><Zap className="h-3.5 w-3.5" aria-hidden /> Improve my prompt</button>
          </div>

          <textarea
            ref={textareaRef}
            placeholder={mode === "create" ? "What should the AI do for you? A rough sentence is enough." : "Paste the prompt you use now."}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void generate(); } }}
            maxLength={MAX_IDEA_CHARS}
            aria-label={mode === "create" ? "Your idea" : "Your current prompt"}
            className="custom-scrollbar mt-4 min-h-[110px] w-full resize-none rounded-2xl border border-zinc-200/80 bg-zinc-50/60 px-4 py-3 text-base leading-relaxed text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white dark:border-white/[0.06] dark:bg-black/20 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/20 dark:focus:bg-black/30"
          />

          <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className={label}>Where you will use it
              <select value={target} onChange={(e) => setTarget(e.target.value as PromptTarget)} className={`${fieldClass} mt-1.5 cursor-pointer dark:[color-scheme:dark]`}>
                {keys(PROMPT_TARGETS).map((id) => <option key={id} value={id}>{PROMPT_TARGETS[id].label}</option>)}
              </select>
            </label>
            <label className={label}>Length
              <select value={detail} onChange={(e) => setDetail(e.target.value as PromptDetail)} className={`${fieldClass} mt-1.5 cursor-pointer dark:[color-scheme:dark]`}>
                {keys(PROMPT_DETAIL).map((id) => <option key={id} value={id}>{PROMPT_DETAIL[id].label}</option>)}
              </select>
            </label>
            <button type="button" onClick={() => void generate()} disabled={busy !== null || !idea.trim()} className={`${primaryButton} group`}>
              {busy === "new" ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Writing</> : <>{mode === "create" ? "Create prompt" : "Improve prompt"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></>}
            </button>
          </div>
        </section>

        <AiToolNotice error={error} className="mt-4" />

        {result ? (
          <section ref={resultRef} className="mt-8 scroll-mt-24 space-y-4" aria-label="Your prompt" aria-busy={busy !== null}>
            <div className={`${surface} overflow-hidden`}>
              <div className="h-1 bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500" />
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 px-4 py-4 sm:px-6 dark:border-white/[0.06]">
                <div>
                  <h2 className="font-semibold">{result.title}</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">For {PROMPT_TARGETS[target].label}{emptyBlanks > 0 ? ` · ${emptyBlanks} ${emptyBlanks === 1 ? "blank" : "blanks"} to fill in` : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {versions.length > 1 && (
                    <select value={shown} onChange={(e) => setShown(Number(e.target.value))} aria-label="Version" className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-sm dark:border-white/[0.08] dark:bg-zinc-900">
                      {versions.map((_, i) => <option key={i} value={i}>Version {i + 1}</option>)}
                    </select>
                  )}
                  <button type="button" onClick={() => void generate()} disabled={busy !== null} className={`${secondaryButton} px-2.5`} title="Write a new one" aria-label="Write a new one"><RefreshCcw className="h-4 w-4" aria-hidden /></button>
                  <button type="button" onClick={download} className={`${secondaryButton} px-2.5`} title="Download" aria-label="Download"><Download className="h-4 w-4" aria-hidden /></button>
                  <button type="button" onClick={copy} className={cn(secondaryButton, copied && "border-emerald-600 bg-emerald-600 text-white hover:text-white dark:border-emerald-600 dark:bg-emerald-600 dark:text-white")}>
                    {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Copied" : "Copy"}
                  </button>
                  <button type="button" onClick={tryInChat} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-rose-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"><MessageSquare className="h-4 w-4" aria-hidden /> Try it in TomatoAI</button>
                </div>
              </div>

              {result.blanks.length > 0 && (
                <div className="grid gap-3 border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-5 sm:grid-cols-2 sm:px-6 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  {result.blanks.map((blank) => (
                    <label key={blank.name} className={label}>{blank.name.charAt(0).toUpperCase() + blank.name.slice(1)}
                      <input value={values[blank.name] ?? ""} onChange={(e) => setValues((v) => ({ ...v, [blank.name]: e.target.value }))} placeholder={blank.hint ? `e.g. ${blank.hint.replace(/^e\.?g\.?,?\s*/i, "")}` : ""} className={`${fieldClass} mt-1.5`} />
                    </label>
                  ))}
                </div>
              )}

              <pre className="custom-scrollbar max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words px-4 py-6 font-sans text-[15px] leading-relaxed text-zinc-800 sm:px-6 dark:text-zinc-200">{finalPrompt}</pre>

              <div className="flex flex-wrap gap-2 border-t border-zinc-200/80 px-4 py-4 sm:px-6 dark:border-white/[0.06]" role="group" aria-label="Change this prompt">
                {keys(PROMPT_REFINEMENTS).map((id) => (
                  <button key={id} type="button" disabled={busy !== null} onClick={() => void generate(id)} className={chipClass(false)}>
                    {busy === id && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}{PROMPT_REFINEMENTS[id].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {result.problems.length > 0 && <Notes title="What was holding it back" items={result.problems} />}
              {result.why.length > 0 && <Notes title="Why this works" items={result.why} />}
              {result.tips.length > 0 && <Notes title="Using it" items={result.tips} />}
            </div>
          </section>
        ) : !busy && (
          <div className="mt-8 text-center">
            <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">{mode === "create" ? "Or start from one of these" : "See what happens to a weak prompt"}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {IDEAS[mode].map((text) => <button key={text} type="button" onClick={() => setIdea(text)} className={chipClass(false)}>{text}</button>)}
            </div>
          </div>
        )}
      </main>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.05);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 20px;
        }
        .dark .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.2);
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 0, 0, 0.2);
        }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.1);
        }
      `}</style>
    </div>
  );
}

function Notes({ title, items }: { title: string; items: string[] }) {
  return (
    <div className={`${surface} p-5 text-sm`}>
      <h3 className="flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-orange-500" aria-hidden /> {title}</h3>
      <ul className="mt-3 list-disc space-y-2 pl-4 leading-relaxed text-zinc-600 dark:text-zinc-300">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    </div>
  );
}
