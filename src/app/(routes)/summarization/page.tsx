"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { motionReveal } from "@/lib/motion";
import { authFetch } from "@/lib/auth-fetch";
import { escapeHtml } from "@/lib/security/html";
import ToolPageNavbar from "@/components/ToolPageNavbar";
import { fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";
import {
  FileText,
  Sparkles,
  MessageSquare,
  Brain,
  Copy,
  Check,
  X,
  ChevronLeft,
  Edit3,
  LucideIcon,
  Upload,
  Loader2,
} from "lucide-react";
import SummarizationFileUploader from "@/components/SummarizationFileUploader";

// Types
type SummaryType = "general" | "bullet" | "executive" | "academic";
type FeatureId = "summary" | "keywords" | "questions" | "analysis";
type Feature = {
  id: FeatureId;
  name: string;
  icon: LucideIcon;
  description: string;
  color: string;
};

type ResultsState = Record<FeatureId, string | undefined>;
type LoadingState = Record<FeatureId, boolean | undefined>;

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

const summaryTypes: { value: SummaryType; label: string }[] = [
  { value: "general", label: "General Summary" },
  { value: "bullet", label: "Bullet Points" },
  { value: "executive", label: "Executive Summary" },
  { value: "academic", label: "Academic Summary" },
];

const initialResultsState: ResultsState = {
  summary: undefined,
  keywords: undefined,
  questions: undefined,
  analysis: undefined,
};

const initialLoadingState: LoadingState = {
  summary: false,
  keywords: false,
  questions: false,
  analysis: false,
};

export default function SummarizationPage() {
  // --- Summarization State & Logic ---
  const [inputText, setInputText] = useState<string>("");
  const [results, setResults] = useState<ResultsState>(initialResultsState);
  const [loading, setLoading] = useState<LoadingState>(initialLoadingState);
  const [activeFeature, setActiveFeature] = useState<FeatureId | null>(null);
  const [summaryType, setSummaryType] = useState<SummaryType>("general");
  const [copied, setCopied] = useState<FeatureId | "">("");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ name: string; type: 'pdf' | 'text'; text: string }>>([]);
  const [showFileUploader, setShowFileUploader] = useState<boolean>(false);
  const [status, setStatus] = useState<"idle" | "extracting" | "processing" | "completed" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [processingStep, setProcessingStep] = useState<string>("");

  const handleFileUpload = (text: string, fileType: 'pdf' | 'text', fileName: string) => {
    setUploadedFiles(prev => [...prev, { name: fileName, type: fileType, text }]);
    setInputText(prev => prev + (prev ? '\n\n' : '') + text);
    setShowFileUploader(false);
  };

  const handleFileUploadError = (error: string) => {
    setError(error);
    setStatus("error");
  };

  const removeUploadedFile = (index: number) => {
    const file = uploadedFiles[index];
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));

    // Remove the file's content from the input text
    const fileTextRegex = new RegExp(`\\[.*${file.name}.*\\][\\s\\S]*?(?=\\[|$)`, 'g');
    setInputText(prev => prev.replace(fileTextRegex, '').trim());
  };

  const handleProcess = async (featureId: FeatureId): Promise<void> => {
    if (!inputText.trim() && uploadedFiles.length === 0) {
      setError("Please enter some text or upload a file to process");
      return;
    }

    setLoading((prev) => ({ ...prev, [featureId]: true }));
    setActiveFeature(featureId);
    setSidebarOpen(true);
    setStatus("processing");
    setError(null);

    // Set processing steps for better UX
    const steps = {
      summary: ["Analyzing content...", "Generating summary...", "Formatting results..."],
      keywords: ["Extracting text...", "Identifying keywords...", "Organizing terms..."],
      questions: ["Understanding content...", "Formulating questions...", "Reviewing questions..."],
      analysis: ["Scanning content...", "Analyzing themes...", "Generating insights..."]
    };

    const currentSteps = steps[featureId] || ["Processing..."];
    let stepIndex = 0;

    const stepInterval = setInterval(() => {
      if (stepIndex < currentSteps.length) {
        setProcessingStep(currentSteps[stepIndex]);
        stepIndex++;
      } else {
        clearInterval(stepInterval);
      }
    }, 800);

    try {
      const res = await authFetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          feature: featureId,
          summaryType: featureId === "summary" ? summaryType : undefined
        }),
      });

      clearInterval(stepInterval);
      setProcessingStep("Finalizing...");

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || "AI processing failed");
      }

      const data = await res.json();
      setResults((prev) => ({ ...prev, [featureId]: data.result }));
      setStatus("completed");
      setProcessingStep("");
    } catch (error) {
      clearInterval(stepInterval);
      console.error("Error processing:", error);
      setError((error instanceof Error && error.message) || "Error processing text. Please try again.");
      setStatus("error");
      setProcessingStep("");
    } finally {
      setLoading((prev) => ({ ...prev, [featureId]: false }));
    }
  };

  const copyToClipboard = async (
    text: string,
    id: FeatureId | ""
  ): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 2000);
    } catch (err) {
      console.error("Failed to copy text:", err);
    }
  };

  const closeSidebar = (): void => {
    setSidebarOpen(false);
    setActiveFeature(null);
  };

  const resetAnalysis = () => {
    setInputText("");
    setResults(initialResultsState);
    setUploadedFiles([]);
    setStatus("idle");
    setError(null);
    setSidebarOpen(false);
    setActiveFeature(null);
  };

  const currentFeature = features.find((f) => f.id === activeFeature);
  const currentResult = activeFeature ? results[activeFeature] : undefined;
  const wordCount = inputText.trim()
    ? inputText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      {/* --- Main Content with Modern & Orange Styling --- */}
      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">

        {status === "idle" || status === "error" ? (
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
                Upload PDFs or paste text to get instant summaries, extract keywords, generate questions, and analyze content.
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
                      <select
                        value={summaryType}
                        onChange={(e) => setSummaryType(e.target.value as SummaryType)}
                        aria-label="Summary style"
                        className={`${fieldClass} h-11 cursor-pointer sm:w-48 dark:[color-scheme:dark]`}
                      >
                        {summaryTypes.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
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
                    <span className="truncate">{inputText.length.toLocaleString()} characters • {wordCount.toLocaleString()} words</span>
                    {uploadedFiles.length > 0 && <span className="font-medium text-orange-600 dark:text-orange-400">{uploadedFiles.length} file(s) uploaded</span>}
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
                    onError={handleFileUploadError}
                  />
                </div>
              )}
            </motion.div>

            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
              >
                <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h4 className="font-semibold">Processing failed</h4>
                  <p className="text-sm">{error}</p>
                </div>
              </motion.div>
            )}

            {/* Features Grid - Responsive columns */}
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Choose what to do</p>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {features.map((feature) => (
                <motion.button
                  key={feature.id}
                  onClick={() => handleProcess(feature.id)}
                  disabled={!inputText.trim() && uploadedFiles.length === 0}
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
                  title: "PDF Support",
                  desc: "Extract and analyze text directly from PDF documents.",
                  icon: (
                    <svg className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  )
                },
                {
                  title: "Multiple Analysis Types",
                  desc: "Summaries, keywords, questions, and deep content analysis.",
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
        ) : status === "processing" ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={motionReveal}
            className="max-w-2xl mx-auto"
          >
            <div className={`${surface} p-6 md:p-8`} aria-live="polite">
              <div className="text-center">
                <div className="relative w-16 h-16 md:w-20 md:h-20 mx-auto mb-6">
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-rose-500 rounded-full animate-pulse opacity-20"></div>
                  <div className="relative w-full h-full bg-gradient-to-r from-orange-500 to-rose-500 rounded-full flex items-center justify-center">
                    <Loader2 className="w-8 h-8 md:w-10 md:h-10 text-white animate-spin" />
                  </div>
                </div>

                <h2 className="mb-3 text-xl font-semibold tracking-tight">
                  {currentFeature?.name} in Progress
                </h2>

                <div className="space-y-3">
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>

                  <p className="text-sm md:text-base text-zinc-600 dark:text-zinc-400 font-medium">
                    {processingStep || "Initializing..."}
                  </p>

                  <div className="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-orange-500 to-rose-500 rounded-full"
                      initial={{ width: "0%" }}
                      animate={{ width: "90%" }}
                      transition={{ duration: 3, ease: "easeInOut" }}
                    />
                  </div>

                  <p className="text-[10px] md:text-xs text-zinc-500 dark:text-zinc-500 mt-4">
                    This usually takes a few seconds...
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ) : status === "completed" && currentResult ? (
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
                {currentFeature?.name} results
              </h2>
            </div>

            <div className={`${surface} p-4 md:p-8`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                <div className="flex items-center space-x-3">
                  {currentFeature && (
                    <div
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${currentFeature.color}`}
                    >
                      <currentFeature.icon className="w-5 h-5 md:w-6 md:h-6 text-white" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-semibold">
                      {activeFeature === "summary"
                        ? `${summaryType.charAt(0).toUpperCase() +
                        summaryType.slice(1)
                        } Summary`
                        : currentFeature?.name}
                    </h3>
                    <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-400">
                      {currentFeature?.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => currentResult && copyToClipboard(currentResult, activeFeature!)}
                  className={primaryButton}
                  type="button"
                >
                  {copied === activeFeature ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy result</span>
                    </>
                  )}
                </button>
              </div>

              <div className="prose prose-gray dark:prose-invert max-w-none">
                <div
                  className="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-4 text-sm leading-relaxed text-zinc-800 dark:border-white/[0.06] dark:bg-black/30 dark:text-zinc-200 md:p-6 md:text-base"
                  dangerouslySetInnerHTML={{
                    __html: escapeHtml(currentResult)
                      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-orange-600 dark:text-orange-400">$1</strong>')
                      .replace(/_(.*?)_/g, '<u>$1</u>')
                      .replace(/^(\d+\.\s)/gm, '<span class="font-bold text-orange-600">$1</span>')
                      .replace(/^(•\s|●\s)/gm, '<span class="text-orange-500 font-bold">•</span> ')
                      .replace(/\n/g, '<br />')
                  }}
                />
              </div>
            </div>
          </motion.div>
        ) : null}
      </main>


    </div>
  );
}
