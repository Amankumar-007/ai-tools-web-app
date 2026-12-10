"use client";

import { useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { postAiTool } from "@/lib/ai-tool-request";
import type { FindResult } from "@/lib/ai/n8n";
import type { ParsedTemplate } from "@/lib/n8n-templates";
import { useDraft } from "@/lib/use-draft";
import AiToolNotice from "@/components/AiToolNotice";
import { chipClass, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";

const EXAMPLES = [
  "Save invoices from Gmail to Drive and log them in a Google Sheet",
  "Answer customer questions on WhatsApp with AI",
  "Summarize new PDFs and send the summary to Slack",
];

/** "Describe it, get the workflow": the AI picks from the library and sketches the nodes the automation needs. */
export default function TemplateFinder({ templates, onExplain, onCopy }: { templates: ParsedTemplate[]; onExplain: (template: ParsedTemplate) => void; onCopy: (template: ParsedTemplate) => void }) {
  const [need, setNeed] = useDraft("tomato_n8n_need");
  const [result, setResult] = useState<FindResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const request = useRef<AbortController | null>(null);

  async function find() {
    if (busy || need.trim().length < 8) return;
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setBusy(true);
    setError(null);
    try {
      setResult(await postAiTool<FindResult>("/api/n8n-assistant", { action: "find", need }, controller.signal));
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause);
    } finally {
      if (request.current === controller) setBusy(false);
    }
  }

  const matches = (result?.matches ?? []).flatMap((match) => {
    const template = templates.find((t) => t.path === match.path);
    return template ? [{ ...match, template }] : [];
  });

  return (
    <section className={`${surface} mt-14 p-5 sm:p-8`} aria-labelledby="finder-heading">
      <h2 id="finder-heading" className="flex items-center gap-2 text-xl font-semibold tracking-tight"><Sparkles className="h-5 w-5 text-orange-500" aria-hidden /> What do you want to automate?</h2>
      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">Describe it in your own words. TomatoAI picks the closest templates and plans the workflow.</p>
      <form onSubmit={(event) => { event.preventDefault(); void find(); }} className="mt-4">
        <textarea
          value={need}
          onChange={(event) => setNeed(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void find(); } }}
          maxLength={800}
          rows={2}
          aria-labelledby="finder-heading"
          placeholder="e.g. When someone fills in my form, add them to a sheet and send a welcome email"
          className="w-full resize-none rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-base leading-relaxed text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {!result && EXAMPLES.map((example) => <button key={example} type="button" onClick={() => setNeed(example)} className={`${chipClass(false)} !whitespace-normal text-left !text-xs`}>{example}</button>)}
          </div>
          <button type="submit" disabled={busy || need.trim().length < 8} className={`${primaryButton} ml-auto`}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}{busy ? "Searching" : "Find my workflow"}{!busy && <ArrowRight className="h-4 w-4" aria-hidden />}</button>
        </div>
      </form>
      <AiToolNotice error={error} onRetry={() => void find()} className="mt-4" />

      {result && (
        <div className="mt-6 border-t border-zinc-200/80 pt-6 dark:border-white/[0.06]" aria-live="polite">
          {result.summary && <p className="text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">{result.summary}</p>}
          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
            <div>
              <h3 className="font-semibold">{matches.length ? "Closest templates" : "No template does this yet"}</h3>
              {matches.length === 0 && <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">Build it with the plan shown here. Each step is one node in n8n.</p>}
              <ol className="mt-3 space-y-3">
                {matches.map(({ template, reason, change }) => (
                  <li key={template.path} className="rounded-2xl border border-zinc-200/80 p-4 dark:border-white/[0.08]">
                    <p className="font-medium leading-snug">{template.name}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{reason}</p>
                    {change && <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400"><span className="font-semibold text-zinc-800 dark:text-zinc-200">To change:</span> {change}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => onExplain(template)} className={secondaryButton}>Explain it</button>
                      <button type="button" onClick={() => onCopy(template)} className={secondaryButton}>Copy JSON</button>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h3 className="font-semibold">The workflow you need</h3>
              <ol className="mt-3 space-y-0">
                {result.plan.map((step, index) => (
                  <li key={index} className="relative flex gap-3 pb-4 last:pb-0">
                    {index < result.plan.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px bg-zinc-200 dark:bg-white/10" aria-hidden />}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-orange-500/10 text-xs font-semibold text-orange-700 dark:text-orange-400">{index + 1}</span>
                    <span className="pt-0.5 text-sm leading-relaxed"><span className="font-semibold">{step.node}</span><span className="block text-zinc-600 dark:text-zinc-400">{step.does}</span></span>
                  </li>
                ))}
              </ol>
              {result.advice.length > 0 && (
                <ul className="mt-5 space-y-2 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                  {result.advice.map((item, i) => <li key={i} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{item}</li>)}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
