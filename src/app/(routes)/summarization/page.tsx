"use client";

import React, { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { motionReveal } from "@/lib/motion";
import { postAiTool } from "@/lib/ai-tool-request";
import { useDraft } from "@/lib/use-draft";
import { countWords, MAX_QUESTION_CHARS, MAX_SUMMARY_CHARS, MIN_SUMMARY_CHARS, readingMinutes, type SummaryFeature, type SummaryLength, type SummaryStyle } from "@/lib/ai/summarize";
import { LANGUAGES } from "@/lib/daily-tools/languages";
import AiToolNotice from "@/components/AiToolNotice";
import ToolPageNavbar from "@/components/ToolPageNavbar";
import { chipClass, fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";
import {
  FileText,
  Sparkles,
  MessageSquare,
  Brain,
  Copy,
  Check,
  X,
  ChevronLeft,
  Download,
  HelpCircle,
  LucideIcon,
  RefreshCcw,
  Upload,
  Loader2,
} from "lucide-react";
import SummarizationFileUploader from "@/components/SummarizationFileUploader";

const TomatoMarkdown = dynamic(() => import("@/components/TomatoMarkdown"), { loading: () => null });

// Types
type FeatureId = Exclude<SummaryFeature, "ask">;
type Feature = {
  id: FeatureId;
  name: string;
  icon: LucideIcon;
  description: string;
  color: string;
};

type Answer = { result: string; words: number; sourceWords: number };
type QuestionAnswer = { question: string; answer: string };

const features: Feature[] = [
  {
    id: "summary",
    name: "Summarize",
    icon: FileText,
    description: "Generate smart summaries",
    color: "from-orange-500 to-red-500",
  },
  {
    id: "keywords",
    name: "Keywords",
    icon: Sparkles,
    description: "Extract key terms",
    color: "from-orange-500 to-yellow-500",
  },
  {
    id: "questions",
    name: "Questions",
    icon: MessageSquare,
    description: "Generate questions",
    color: "from-orange-500 to-pink-500",
  },
  {
    id: "analysis",
    name: "Analyze",
    icon: Brain,
    description: "Content insights",
    color: "from-orange-500 to-purple-500",
  },
];

const summaryTypes: { value: SummaryStyle; label: string }[] = [
  { value: "general", label: "General summary" },
  { value: "bullet", label: "Bullet points" },
  { value: "executive", label: "Executive summary" },
  { value: "academic", label: "Academic summary" },
  { value: "simple", label: "Explain simply" },
];
const lengths: { value: SummaryLength; label: string }[] = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "detailed", label: "Detailed" },
];

export default function SummarizationPage() {
  const [inputText, setInputText] = useDraft("tomato_summarizer_text");
  const [view, setView] = useState<"form" | "result">("form");
  const [results, setResults] = useState<Partial<Record<FeatureId, Answer>>>({});
  const [questions, setQuestions] = useState<QuestionAnswer[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState<SummaryFeature | null>(null);
  const [activeFeature, setActiveFeature] = useState<FeatureId>("summary");
  const [summaryType, setSummaryType] = useState<SummaryStyle>("general");
  const [length, setLength] = useState<SummaryLength>("medium");
  const [language, setLanguage] = useState("auto");
  const [copied, setCopied] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; type: 'pdf' | 'text'; text: string }>>([]);
  const [showFileUploader, setShowFileUploader] = useState<boolean>(false);
  const [error, setError] = useState<unknown>(null);
  const request = useRef<AbortController | null>(null);

  const wordCount = countWords(inputText);
  const tooLong = inputText.trim().length > MAX_SUMMARY_CHARS;
  const tooShort = inputText.trim().length < MIN_SUMMARY_CHARS;

  const handleFileUpload = (text: string, fileType: 'pdf' | 'text', fileName: string) => {
    setUploadedFiles(prev => [...prev, { name: fileName, type: fileType, text }]);
    setInputText(prev => prev + (prev ? '\n\n' : '') + text);
    setShowFileUploader(false);
    setError(null);
  };

  const removeUploadedFile = (index: number) => {
    const file = uploadedFiles[index];
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    // Take the file's own text back out; anything typed around it stays.
    setInputText(prev => prev.split(file.text).join('').replace(/\n{3,}/g, '\n\n').trim());
  };

  const run = async (feature: SummaryFeature, ask = ""): Promise<void> => {
    if (busy) return;
    if (tooShort) { setError("Add at least a paragraph of text, or upload a file."); return; }
    if (tooLong) { setError(`That text is too long. The limit is ${MAX_SUMMARY_CHARS.toLocaleString()} characters (about 40 pages). Try one part at a time.`); return; }
    const controller = new AbortController();
    request.current = controller;
    setBusy(feature);
    setError(null);
    if (feature !== "ask") setActiveFeature(feature);
    try {
      const answer = await postAiTool<Answer>("/api/summarize", { text: inputText, feature, summaryType, length, language, question: ask || undefined }, controller.signal);
      if (feature === "ask") {
        setQuestions(prev => [...prev, { question: ask, answer: answer.result }]);
        setQuestion("");
      } else {
        setResults(prev => ({ ...prev, [feature]: answer }));
      }
      setView("result");
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause);
    } finally {
      if (request.current === controller) { request.current = null; setBusy(null); }
    }
  };

  const cancel = () => { request.current?.abort(); request.current = null; setBusy(null); };

  /** Open a result that is already there, or make it. */
  const openFeature = (feature: FeatureId) => {
    if (results[feature]) { setActiveFeature(feature); setError(null); } else void run(feature);
  };

  // A different text or different settings make the old answers wrong, so going back clears them.
  const backToText = () => { cancel(); setResults({}); setQuestions([]); setError(null); setView("form"); };

  const startOver = () => { backToText(); setInputText(""); setUploadedFiles([]); };

  const currentFeature = features.find((f) => f.id === activeFeature)!;
  const current = results[activeFeature];

  const copyResult = async () => {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  };

  const downloadResults = () => {
    const parts = features.filter((f) => results[f.id]).map((f) => `# ${f.name}\n\n${results[f.id]!.result}`);
    if (questions.length) parts.push(`# Your questions\n\n${questions.map((q) => `**${q.question}**\n\n${q.answer}`).join("\n\n")}`);
    const url = URL.createObjectURL(new Blob([parts.join("\n\n---\n\n")], { type: "text/markdown" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "tomatoai-summary.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      {/* --- Main Content with Modern & Orange Styling --- */}
      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">

        {view === "form" && !busy ? (
          <div className="max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={motionReveal}
              className="mb-10 text-center md:mb-14"
            >
              <HeroPill>AI summarizer · PDFs and plain text</HeroPill>
              <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
                Summarize any content <span className={gradientText}>with AI precision.</span>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
                Upload a PDF or Word file, or paste text. Get a summary, keywords, study questions or an analysis, then ask your own questions, in 12 languages.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...motionReveal, delay: 0.2 }}
              className={`${surface} mb-6 p-1`}
            >
              {!showFileUploader ? (
                <div className="p-4 md:p-8">
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                    <h2 className="text-xl font-semibold tracking-tight">
                      Enter your content
                    </h2>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <button
                        onClick={() => setShowFileUploader(true)}
                        className={`${secondaryButton} h-11 whitespace-nowrap`}
                        type="button"
                      >
                        <Upload className="h-4 w-4" />
                        <span>Upload files</span>
                      </button>
                    </div>
                  </div>

                  {/* Uploaded Files List */}
                  {uploadedFiles.length > 0 && (
                    <div className="mb-6">
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-white mb-3">Uploaded Files</h3>
                      <div className="space-y-2">
                        {uploadedFiles.map((file, index) => (
                          <div key={index} className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
                            <div className="flex items-center space-x-3 overflow-hidden">
                              {file.type === 'pdf' ? (
                                <FileText className="w-5 h-5 text-red-500 shrink-0" />
                              ) : (
                                <FileText className="w-5 h-5 text-blue-500 shrink-0" />
                              )}
                              <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300 truncate">{file.name}</span>
                            </div>
                            <button
                              onClick={() => removeUploadedFile(index)}
                              className="shrink-0 rounded-full p-1.5 transition-colors hover:bg-zinc-200 dark:hover:bg-white/10"
                              aria-label="Remove file"
                            >
                              <X className="w-4 h-4 text-zinc-500" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Paste your content here to analyze with AI or upload files..."
                    aria-label="Content to analyze"
                    className="h-40 w-full resize-none rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-[15px] leading-relaxed text-zinc-800 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25 md:h-48 md:p-5"
                  />

                  <div className="mt-3 text-xs text-zinc-500 dark:text-zinc-400 flex flex-col sm:flex-row justify-between gap-1 overflow-hidden">
                    <span className={tooLong ? "font-medium text-red-600 dark:text-red-400" : "truncate"}>
                      {inputText.length.toLocaleString()}{tooLong && ` of ${MAX_SUMMARY_CHARS.toLocaleString()}`} characters • {wordCount.toLocaleString()} words{wordCount > 0 && ` • ${readingMinutes(wordCount)} min read`}
                    </span>
                    {uploadedFiles.length > 0 && <span className="font-medium text-orange-600 dark:text-orange-400">{uploadedFiles.length} file(s) uploaded</span>}
                  </div>

                  <div className="mt-5 grid gap-3 border-t border-zinc-200/80 pt-5 dark:border-white/[0.06] sm:grid-cols-3">
                    <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Summary style
                      <select value={summaryType} onChange={(e) => setSummaryType(e.target.value as SummaryStyle)} className={`${fieldClass} mt-1.5 cursor-pointer dark:[color-scheme:dark]`}>
                        {summaryTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Summary length
                      <select value={length} onChange={(e) => setLength(e.target.value as SummaryLength)} className={`${fieldClass} mt-1.5 cursor-pointer dark:[color-scheme:dark]`}>
                        {lengths.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Answer language
                      <select value={language} onChange={(e) => setLanguage(e.target.value)} className={`${fieldClass} mt-1.5 cursor-pointer dark:[color-scheme:dark]`}>
                        <option value="auto">Same as the text</option>
                        {LANGUAGES.map((item) => <option key={item.id} value={item.id}>{item.label}{item.native !== item.label ? ` (${item.native})` : ""}</option>)}
                      </select>
                    </label>
                  </div>
                </div>
              ) : (
                <div className="p-4 md:p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold tracking-tight">
                      Upload documents
                    </h2>
                    <button
                      onClick={() => setShowFileUploader(false)}
                      className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                      type="button"
                      aria-label="Back to text input"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <SummarizationFileUploader
                    onFileProcessed={handleFileUpload}
                    onError={(message) => { setError(message); setShowFileUploader(false); }}
                  />
                </div>
              )}
            </motion.div>

            <AiToolNotice error={error} className="mb-6" />

            {/* Features Grid - Responsive columns */}
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Choose what to do</p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {features.map((feature) => (
                <motion.button
                  key={feature.id}
                  onClick={() => void run(feature.id)}
                  disabled={tooShort}
                  className={`${surface} group p-4 text-center transition-colors hover:border-zinc-300 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:border-white/15 md:p-5`}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div
                    className={`mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${feature.color} shadow-sm transition-transform duration-300 group-hover:scale-105 md:h-11 md:w-11`}
                  >
                    <feature.icon className="h-5 w-5 text-white" />
                  </div>
                  <h3 className="mb-0.5 text-sm font-semibold">
                    {feature.name}
                  </h3>
                  <p className="hidden text-xs leading-relaxed text-zinc-500 dark:text-zinc-400 sm:block">
                    {feature.description}
                  </p>
                </motion.button>
              ))}
            </div>

            <div className="mt-12 grid grid-cols-1 gap-4 md:mt-16 md:grid-cols-3">
              {[
                {
                  title: "Smart Summaries",
                  desc: "AI-powered summaries that capture the essence of any content.",
                  icon: (
                    <svg className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  )
                },
                {
                  title: "PDF and Word files",
                  desc: "Reads the text of PDF, Word and text files, up to about 40 pages at a time.",
                  icon: (
                    <svg className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  )
                },
                {
                  title: "Ask your document",
                  desc: "Follow up with your own questions and get answers quoted from the text.",
                  icon: (
                    <svg className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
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
                  <h4 className="mb-1.5 font-semibold">{item.title}</h4>
                  <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        ) : view === "form" ? (
          <div className="mx-auto max-w-2xl">
            <div className={`${surface} p-8 text-center md:p-12`} aria-live="polite">
              <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-r from-orange-500 to-rose-500">
                <Loader2 className="h-8 w-8 animate-spin text-white" aria-hidden />
              </div>
              <h2 className="text-xl font-semibold tracking-tight">Reading {wordCount.toLocaleString()} words</h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Usually 5 to 20 seconds. Long documents can take up to a minute.</p>
              <button type="button" onClick={cancel} className={`${secondaryButton} mt-6`}>Cancel</button>
            </div>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={motionReveal} className="mx-auto max-w-4xl">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={backToText} className={secondaryButton}><ChevronLeft className="h-4 w-4" aria-hidden /> Edit text or settings</button>
              <button type="button" onClick={startOver} className={secondaryButton}>Start with new text</button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="What to show">
              {features.map((feature) => (
                <button key={feature.id} type="button" aria-pressed={activeFeature === feature.id} disabled={busy !== null} onClick={() => openFeature(feature.id)} className={chipClass(activeFeature === feature.id)}>
                  {busy === feature.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : results[feature.id] ? <Check className="h-3.5 w-3.5" aria-hidden /> : <feature.icon className="h-3.5 w-3.5" aria-hidden />}
                  {feature.name}
                </button>
              ))}
            </div>

            <AiToolNotice error={error} className="mb-4" onRetry={question.trim() ? undefined : () => void run(activeFeature)} />

            <section className={`${surface} p-5 md:p-8`} aria-label={`${currentFeature.name} result`} aria-busy={busy === activeFeature}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{activeFeature === "summary" ? summaryTypes.find((t) => t.value === summaryType)!.label : currentFeature.name}</h2>
                  {current && activeFeature === "summary" && current.sourceWords > current.words && (
                    <p className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
                      {current.sourceWords.toLocaleString()} words down to {current.words.toLocaleString()}
                      {readingMinutes(current.sourceWords) > readingMinutes(current.words) && `, saving about ${readingMinutes(current.sourceWords) - readingMinutes(current.words)} min of reading`}
                    </p>
                  )}
                </div>
                {current && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void run(activeFeature)} disabled={busy !== null} className={`${secondaryButton} px-3`} title="Write it again" aria-label="Write it again"><RefreshCcw className="h-4 w-4" aria-hidden /></button>
                    <button type="button" onClick={downloadResults} className={`${secondaryButton} px-3`} title="Download everything" aria-label="Download everything"><Download className="h-4 w-4" aria-hidden /></button>
                    <button type="button" onClick={copyResult} className={primaryButton}>{copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}{copied ? "Copied" : "Copy"}</button>
                  </div>
                )}
              </div>
              {busy === activeFeature ? (
                <div className="flex items-center gap-3 py-10 text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite"><Loader2 className="h-5 w-5 animate-spin text-orange-500" aria-hidden /> Working on it...</div>
              ) : current ? (
                <div className="text-[15px] leading-relaxed text-zinc-800 dark:text-zinc-200 [&_h3]:text-base [&_h3]:font-semibold"><TomatoMarkdown content={current.result} /></div>
              ) : (
                <p className="py-6 text-sm text-zinc-500 dark:text-zinc-400">Nothing here yet.</p>
              )}
            </section>

            <section className={`${surface} mt-4 p-5 md:p-8`} aria-labelledby="ask-heading">
              <h2 id="ask-heading" className="flex items-center gap-2 text-lg font-semibold"><HelpCircle className="h-5 w-5 text-orange-500" aria-hidden /> Ask about this text</h2>
              {questions.map((item, index) => (
                <div key={index} className="mt-5 border-t border-zinc-200/80 pt-5 dark:border-white/[0.06]">
                  <p className="font-semibold">{item.question}</p>
                  <div className="mt-2 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300"><TomatoMarkdown content={item.answer} /></div>
                </div>
              ))}
              <form onSubmit={(event) => { event.preventDefault(); if (question.trim()) void run("ask", question.trim()); }} className="mt-5 flex flex-col gap-2 sm:flex-row">
                <input value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={MAX_QUESTION_CHARS} aria-label="Your question" placeholder="e.g. What does it say about the deadline?" className={fieldClass} />
                <button type="submit" disabled={busy !== null || question.trim().length < 3} className={`${primaryButton} shrink-0`}>{busy === "ask" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}{busy === "ask" ? "Looking" : "Ask"}</button>
              </form>
            </section>
          </motion.div>
        )}
      </main>


    </div>
  );
}
