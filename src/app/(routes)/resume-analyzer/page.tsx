"use client";

import React, { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { motionReveal } from "@/lib/motion";
import { authFetch } from "@/lib/auth-fetch";
import ToolPageNavbar from "@/components/ToolPageNavbar";
import { gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";

import { AppState } from "../../../types/types";
import FileUploader from "../../../components/FileUploader";
import ProcessingOverlay from "../../../components/ProcessingOverlay";
import ResultsSection from "../../../components/ResultsSection";
import { extractTextFromPdf } from "../../../services/pdfService";
import { ChevronLeft, AlertTriangle, Zap, ShieldCheck, Edit, Copy } from "lucide-react";

export default function ResumeAnalyzer() {
  // --- Resume Analyzer State & Logic ---
  const [state, setState] = useState<AppState & { optimizedResume?: string }>({
    status: "idle",
    result: null,
    error: null,
    fileName: null,
  });
  const [jobDescription, setJobDescription] = useState("");
  const [resumeText, setResumeText] = useState("");
  // Stores the structured JSON from the structuring step for use in optimize
  const [structuredResumeData, setStructuredResumeData] = useState<Record<string, unknown> | null>(null);

  const handleFileSelect = useCallback(async (file: File) => {
    setState((prev) => ({
      ...prev,
      status: "extracting",
      error: null,
      fileName: file.name,
    }));

    try {
      // ── Step 1: Extract raw text from PDF ──────────────────────────────
      const text = await extractTextFromPdf(file);
      setResumeText(text);

      if (!text || text.length < 50) {
        throw new Error(
          "Could not extract enough text from the PDF. It might be an image-only file or corrupted."
        );
      }

      // ── Step 2: Structure raw text into JSON via AI ─────────────────────
      setState((prev) => ({ ...prev, status: "structuring" }));
      const structureRes = await authFetch("/api/structure-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: text }),
      });

      let structuredData: Record<string, unknown>;
      if (!structureRes.ok) {
        // Graceful fallback: wrap raw text so analysis can still run
        console.warn("Structuring step failed, using raw text fallback");
        structuredData = { rawText: text, sections: {}, contact: {}, experience: [], education: [], skills: {} };
      } else {
        structuredData = await structureRes.json();
      }
      setStructuredResumeData(structuredData);

      // ── Step 3: AI Analysis using structured data ──────────────────────
      setState((prev) => ({ ...prev, status: "analyzing" }));
      const res = await authFetch("/api/analyze-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ structuredData, jobDescription }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || "AI analysis failed");
      }

      const analysis = await res.json();

      setState((prev) => ({
        ...prev,
        status: "completed",
        result: analysis,
      }));
    } catch (err) {
      console.error("Analysis Pipeline Error:", err);
      setState((prev) => ({
        ...prev,
        status: "error",
        error: (err instanceof Error && err.message) || "An unexpected error occurred during analysis.",
      }));
    }
  }, [jobDescription]);

  const handleOptimize = async () => {
    if (!resumeText || !jobDescription) return;

    setState((prev) => ({ ...prev, status: "optimizing" }));
    try {
      const res = await authFetch("/api/optimize-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Pass structured data if available, fallback to raw text
        body: JSON.stringify({
          structuredData: structuredResumeData ?? { rawText: resumeText },
          jobDescription
        }),
      });

      if (!res.ok) {
        throw new Error("Resume optimization failed");
      }

      const data = await res.json();
      setState((prev) => ({
        ...prev,
        status: "completed",
        optimizedResume: data.optimizedText,
      }));
    } catch (err) {
      setState((prev) => ({
        ...prev,
        status: "error",
        error: err instanceof Error ? err.message : "Resume optimization failed",
      }));
    }
  };

  const resetAnalysis = () => {
    setState({
      status: "idle",
      result: null,
      error: null,
      fileName: null,
    });
    setResumeText("");
    setStructuredResumeData(null);
  };

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      {/* --- Main Content with Modern & Orange Styling --- */}
      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">

        {state.status === "idle" || state.status === "error" ? (
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={motionReveal}
              className="mb-10 text-center md:mb-14"
            >
              <HeroPill>AI resume analysis · ATS score in seconds</HeroPill>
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
                  placeholder="Paste the job description here to get a tailored ATS score and matching analysis..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                />
              </div>

              <div className={`${surface} p-2`}>
                <FileUploader onFileSelect={handleFileSelect} disabled={false} />
              </div>
            </motion.div>

            {state.error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 md:mt-8"
              >
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <div className="overflow-hidden">
                  <h4 className="text-sm font-semibold">Analysis failed</h4>
                  <p className="text-xs md:text-sm">{state.error}</p>
                </div>
              </motion.div>
            )}

            <div className="mt-12 grid grid-cols-1 gap-4 md:mt-16 md:grid-cols-3">
              {[
                {
                  title: "Instant Scoring",
                  desc: "Real-time evaluation based on 100+ professional data points.",
                  icon: (
                    <Zap className="h-5 w-5" />
                  )
                },
                {
                  title: "ATS Compatibility",
                  desc: "Ensures your resume is readable by automated hiring systems.",
                  icon: (
                    <ShieldCheck className="h-5 w-5" />
                  )
                },
                {
                  title: "Actionable Points",
                  desc: "Clear, specific instructions on how to rewrite weak sections.",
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
        ) : state.status === "completed" && (state.result || state.optimizedResume) ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={motionReveal}
            className="max-w-6xl mx-auto"
          >
            <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center mb-6 md:mb-8">
              <button
                type="button"
                onClick={resetAnalysis}
                className={secondaryButton}
              >
                <ChevronLeft className="w-4 h-4 md:w-5 md:h-5" />
                Analyze Another
              </button>
              <h2 className="text-2xl font-semibold tracking-tight">
                {state.optimizedResume ? "Optimized Resume" : "Analysis Results"}
              </h2>
            </div>

            {state.optimizedResume ? (
              <div className={`${surface} p-4 md:p-8`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <h3 className="text-lg font-semibold">Your tailored resume</h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(state.optimizedResume || "")
                        .then(() => toast.success("Resume copied to clipboard"))
                        .catch(() => toast.error("Couldn't copy. Select the text and copy it instead."));
                    }}
                    className={`${primaryButton} w-full sm:w-auto`}
                  >
                    <Copy className="h-4 w-4" /> Copy to clipboard
                  </button>
                </div>
                <div className="max-w-none overflow-x-auto whitespace-pre-wrap rounded-2xl border border-zinc-200/80 bg-zinc-50 p-4 font-mono text-xs text-zinc-700 dark:border-white/[0.06] dark:bg-black/30 dark:text-zinc-300 md:p-6 md:text-sm">
                  {state.optimizedResume}
                </div>
              </div>
            ) : (
              <ResultsSection
                result={state.result!}
                onReset={resetAnalysis}
                onOptimize={jobDescription ? handleOptimize : undefined}
              />
            )}
          </motion.div>
        ) : null}
      </main>

      {(state.status === "extracting" || state.status === "structuring" || state.status === "analyzing" || state.status === "optimizing") && (
        <ProcessingOverlay status={state.status as "extracting" | "structuring" | "analyzing" | "optimizing"} />
      )}

    </div>
  );
}

