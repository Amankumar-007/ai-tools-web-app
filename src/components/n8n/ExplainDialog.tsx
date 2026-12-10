"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Loader2, X } from "lucide-react";
import { postAiTool } from "@/lib/ai-tool-request";
import type { ParsedTemplate } from "@/lib/n8n-templates";
import AiToolNotice from "@/components/AiToolNotice";
import { fieldClass, primaryButton } from "@/components/ui/page-chrome";

const TomatoMarkdown = dynamic(() => import("@/components/TomatoMarkdown"), { loading: () => null });

/** Explains one workflow in plain words and answers questions about setting it up. Mounted only while open. */
export default function ExplainDialog({ template, onClose }: { template: ParsedTemplate; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [guide, setGuide] = useState("");
  const [answers, setAnswers] = useState<{ question: string; answer: string }[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; element?.close(); };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setError(null);
    postAiTool<{ answer: string }>("/api/n8n-assistant", { action: "explain", path: template.path }, controller.signal)
      .then((result) => setGuide(result.answer))
      .catch((cause) => { if (!controller.signal.aborted) setError(cause); });
    return () => controller.abort();
  }, [template.path, attempt]);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    const asked = question.trim();
    if (!asked || busy) return;
    setBusy(true);
    setError(null);
    try {
      const { answer } = await postAiTool<{ answer: string }>("/api/n8n-assistant", { action: "explain", path: template.path, question: asked });
      setAnswers((list) => [...list, { question: asked, answer }]);
      setQuestion("");
    } catch (cause) {
      setError(cause);
    } finally {
      setBusy(false);
    }
  }

  const prose = "text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-zinc-900 dark:[&_h3]:text-white";
  return (
    <dialog
      ref={dialog}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}
      aria-labelledby="explain-title"
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-3xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/60 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4 dark:border-white/10 sm:px-7">
          <h2 id="explain-title" className="text-lg font-semibold leading-snug">{template.name}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7" aria-live="polite">
          {guide ? <div className={prose}><TomatoMarkdown content={guide} /></div> : !error && <p className="flex items-center gap-3 py-8 text-sm text-zinc-500 dark:text-zinc-400"><Loader2 className="h-5 w-5 animate-spin text-orange-500" aria-hidden /> Reading the workflow{template.nodeCount ? ` (${template.nodeCount} nodes)` : ""}</p>}
          {answers.map((item, index) => (
            <div key={index} className="mt-6 border-t border-zinc-200 pt-5 dark:border-white/10"><p className="font-semibold">{item.question}</p><div className={`mt-2 ${prose}`}><TomatoMarkdown content={item.answer} /></div></div>
          ))}
          <AiToolNotice error={error} onRetry={guide ? undefined : () => setAttempt((n) => n + 1)} className="mt-4" />
        </div>
        {guide && (
          <form onSubmit={ask} className="flex gap-2 border-t border-zinc-200 px-5 py-4 dark:border-white/10 sm:px-7">
            <input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} aria-label="Ask about this workflow" placeholder="Ask about this workflow, e.g. where do I put my API key?" className={fieldClass} />
            <button type="submit" disabled={busy || !question.trim()} className={`${primaryButton} shrink-0`}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-label="Answering" /> : "Ask"}</button>
          </form>
        )}
      </div>
    </dialog>
  );
}
