"use client";

import React, { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { motionReveal } from "@/lib/motion";
import { postAiTool } from "@/lib/ai-tool-request";
import { MAX_JOB_CHARS, MIN_RESUME_CHARS } from "@/lib/ai/resume-checks";
import type { OptimizedResume } from "@/lib/ai/resume";
import { readDocumentText } from "@/lib/read-document";
import { useDraft } from "@/lib/use-draft";
import AiToolNotice from "@/components/AiToolNotice";
import ToolPageNavbar from "@/components/ToolPageNavbar";
import { gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";

import type { AnalysisResult } from "../../../types/types";
import FileUploader from "../../../components/FileUploader";
import ProcessingOverlay from "../../../components/ProcessingOverlay";
import ResultsSection from "../../../components/ResultsSection";
import { AlertTriangle, Check, ChevronLeft, Copy, Download, Edit, ShieldCheck, Zap } from "lucide-react";

const TomatoMarkdown = dynamic(() => import("@/components/TomatoMarkdown"), { loading: () => null });

type Busy = "extracting" | "analyzing" | "optimizing";

export default function ResumeAnalyzer() {
  const [busy, setBusy] = useState<Busy | null>(null);
  const [view, setView] = useState<"form" | "analysis" | "optimized">("form");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [optimized, setOptimized] = useState<OptimizedResume | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [jobDescription, setJobDescription] = useDraft("tomato_resume_job");
  const [resumeText, setResumeText] = useDraft("tomato_resume_text");
  const request = useRef<AbortController | null>(null);

  const cancel = () => { request.current?.abort(); request.current = null; setBusy(null); };

  /** Runs one step, keeping what is already on screen if it fails. */
  const run = async (step: Busy, work: (signal: AbortSignal) => Promise<void>) => {
    const controller = new AbortController();
    request.current = controller;
    setBusy(step);
    setError(null);
    try {
      await work(controller.signal);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause);
    } finally {
      if (request.current === controller) { request.current = null; setBusy(null); }
    }
  };

  const analyze = (text: string) => run("analyzing", async (signal) => {
    if (text.trim().length < MIN_RESUME_CHARS) throw new Error("There is too little text to review. Upload the full resume, or paste its text.");
    const result = await postAiTool<AnalysisResult>("/api/analyze-resume", { resume: text, jobDescription }, signal);
    setAnalysis(result);
    setOptimized(null);
    setView("analysis");
    window.scrollTo({ top: 0 });
  });

  const handleFileSelect = async (file: File) => {
    let text = "";
    await run("extracting", async () => {
      text = await readDocumentText(file);
      setResumeText(text);
    });
    if (text) await analyze(text);
  };

  const optimize = () => run("optimizing", async (signal) => {
    setOptimized(await postAiTool<OptimizedResume>("/api/optimize-resume", { resume: resumeText, jobDescription }, signal));
    setView("optimized");
    window.scrollTo({ top: 0 });
  });

  const resetAnalysis = () => { cancel(); setAnalysis(null); setOptimized(null); setError(null); setResumeText(""); setView("form"); };

  const copyResume = () => {
    navigator.clipboard?.writeText(optimized?.resume || "")
      .then(() => toast.success("Resume copied"))
      .catch(() => toast.error("Couldn't copy. Select the text and copy it instead."));
  };
  const downloadResume = () => {
    const url = URL.createObjectURL(new Blob([optimized?.resume || ""], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "improved-resume.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      {/* --- Main Content with Modern & Orange Styling --- */}
      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">

        {view === "form" ? (
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={motionReveal}
              className="mb-10 text-center md:mb-14"
            >
              <HeroPill>AI resume analysis · ATS checks and job match</HeroPill>
              <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
                Optimize your resume <span className={gradientText}>for the modern job market.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
                Add your job description and resume to get an instant ATS score and professional feedback tailored to your target role.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...motionReveal, delay: 0.2 }}
              className="space-y-4 md:space-y-6"
            >
              <div className={`${surface} p-4 md:p-6`}>
                <label htmlFor="job-description" className="mb-2 flex items-center justify-between px-1 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Target job description <span className="text-xs font-normal text-zinc-400">Optional</span>
                </label>
                <textarea
                  id="job-description"
                  className="h-32 w-full resize-none rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-800 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:placeholder:text-zinc-500 dark:focus:border-white/25 md:h-40 md:text-base"
                  placeholder="Paste the job description here to see how well you match it and which skills are missing..."
                  maxLength={MAX_JOB_CHARS}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              <div className={`${surface} p-2`}>
                <FileUploader onFileSelect={handleFileSelect} disabled={busy !== null} />
              </div>

              <details className={`${surface} p-4 md:p-6`} open={Boolean(resumeText)}>
                <summary className="cursor-pointer text-sm font-semibold text-zinc-800 dark:text-zinc-200">Or paste your resume as text</summary>
                <textarea
                  aria-label="Resume text"
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste the whole resume here..."
                  className="mt-4 h-48 w-full resize-y rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-800 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-200 dark:placeholder:text-zinc-500 dark:focus:border-white/25"
                />
                <button type="button" onClick={() => void analyze(resumeText)} disabled={busy !== null || resumeText.trim().length < MIN_RESUME_CHARS} className={`${primaryButton} mt-3 w-full sm:w-auto`}>Analyze this text</button>
              </details>
            </motion.div>

            <AiToolNotice error={error} className="mt-6" />

            <div className="mt-12 grid grid-cols-1 gap-4 md:mt-16 md:grid-cols-3">
              {[
                {
                  title: "A score you can trust",
                  desc: "Contact details, sections, dates, numbers and verbs are measured, so the same resume always scores the same on them.",
                  icon: (
                    <Zap className="h-5 w-5" />
                  )
                },
                {
                  title: "ATS Compatibility",
                  desc: "Shows which skills from the job post are in your resume, and which are really missing.",
                  icon: (
                    <ShieldCheck className="h-5 w-5" />
                  )
                },
                {
                  title: "An honest rewrite",
                  desc: "Rewrites your resume for the job without inventing anything, and lists any number you should confirm.",
                  icon: (
                    <Edit className="h-5 w-5" />
                  )
                }
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ ...motionReveal, delay: Math.min(i, 6) * 0.035 }}
                  className={`${surface} p-5 md:p-6`}
                >
                  <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400">
                    {item.icon}
                  </div>
                  <h4 className="mb-1.5 font-semibold text-zinc-900 dark:text-zinc-100">{item.title}</h4>
                  <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={motionReveal}
            className="max-w-6xl mx-auto"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 md:mb-8">
              {view === "optimized" ? (
                <button type="button" onClick={() => setView("analysis")} className={secondaryButton}><ChevronLeft className="h-4 w-4" aria-hidden /> Back to the analysis</button>
              ) : (
                <button type="button" onClick={resetAnalysis} className={secondaryButton}><ChevronLeft className="h-4 w-4" aria-hidden /> Analyze another</button>
              )}
              {view === "analysis" && optimized && <button type="button" onClick={() => setView("optimized")} className={secondaryButton}>See the improved resume</button>}
            </div>

            <AiToolNotice error={error} className="mb-6" />

            {view === "optimized" && optimized ? (
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <section className={`${surface} p-5 md:p-8`} aria-labelledby="improved-heading">
                  <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <h2 id="improved-heading" className="text-xl font-semibold">Your improved resume</h2>
                    <div className="flex gap-2">
                      <button type="button" onClick={downloadResume} className={`${secondaryButton} px-3`} title="Download" aria-label="Download"><Download className="h-4 w-4" aria-hidden /></button>
                      <button type="button" onClick={copyResume} className={`${primaryButton} flex-1 sm:flex-none`}><Copy className="h-4 w-4" aria-hidden /> Copy</button>
                    </div>
                  </div>
                  <div className="text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200 [&_h1]:mt-0 [&_h1]:text-2xl [&_h2]:border-b [&_h2]:border-zinc-200 [&_h2]:pb-1 [&_h2]:text-lg [&_h3]:text-base dark:[&_h2]:border-white/10">
                    <TomatoMarkdown content={optimized.resume} />
                  </div>
                </section>
                <aside className="space-y-4 lg:sticky lg:top-24">
                  {(optimized.confirmNumbers.length > 0 || /\[add number\]/i.test(optimized.resume)) && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                      <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" aria-hidden /> Check before you send it</p>
                      {optimized.confirmNumbers.length > 0 && <p className="mt-2">These numbers were not in your resume. Correct or remove them: <strong>{optimized.confirmNumbers.join(", ")}</strong></p>}
                      {/\[add number\]/i.test(optimized.resume) && <p className="mt-2">Replace each <strong>[add number]</strong> with your real figure, or delete it.</p>}
                    </div>
                  )}
                  {optimized.keywordsAfter !== undefined && (
                    <div className={`${surface} p-5 text-sm`}>
                      <p className="font-semibold">Words shared with the job post</p>
                      <p className="mt-2 text-2xl font-semibold tabular-nums">{optimized.keywordsBefore}% <span className="text-zinc-400">to</span> {optimized.keywordsAfter}%</p>
                      <p className="mt-1 text-zinc-500 dark:text-zinc-400">It only rises for skills you already have.</p>
                    </div>
                  )}
                  {optimized.changes.length > 0 && (
                    <div className={`${surface} p-5 text-sm`}>
                      <p className="font-semibold">What changed</p>
                      <ul className="mt-3 space-y-2 text-zinc-600 dark:text-zinc-300">{optimized.changes.map((item, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />{item}</li>)}</ul>
                    </div>
                  )}
                  {optimized.gaps.length > 0 && (
                    <div className={`${surface} p-5 text-sm`}>
                      <p className="font-semibold">Gaps for this job</p>
                      <p className="mt-1 text-zinc-500 dark:text-zinc-400">Left out of your resume because it does not show them.</p>
                      <ul className="mt-3 list-disc space-y-2 pl-4 text-zinc-600 dark:text-zinc-300">{optimized.gaps.map((item, i) => <li key={i}>{item}</li>)}</ul>
                    </div>
                  )}
                </aside>
              </div>
            ) : analysis ? (
              <ResultsSection result={analysis} onReset={resetAnalysis} onOptimize={optimize} hasJob={Boolean(jobDescription.trim())} />
            ) : null}
          </motion.div>
        )}
      </main>

      {busy && <ProcessingOverlay status={busy} onCancel={busy === "extracting" ? undefined : cancel} />}
    </div>
  );
}

