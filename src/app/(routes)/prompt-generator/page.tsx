"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Copy,
  Download,
  Loader2,
  Sparkles,
  Wand2,
  ArrowRight,
  Check,
  RefreshCcw,
  Zap,
  Brain,
  Shield,
  Layout,
  MessageSquare,
  Search,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import MainNavbar from "@/components/MainNavbar";
import { chipClass, gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, secondaryButton, surface } from "@/components/ui/page-chrome";
import { getCurrentUser, signOut } from "@/lib/supabase";
import { authFetch } from "@/lib/auth-fetch";
import { useRouter } from "next/navigation";

// Model Selector Component for the Prompt Generator
const ModelPicker = ({ selectedModel, onSelect }: { selectedModel: string, onSelect: (id: string) => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const models = [
    { id: "google/gemini-2.0-flash-exp:free", name: "Gemini 2.0 Flash", description: "Vibrant & Ultra-fast", icon: <Zap className="w-4 h-4" /> },
    { id: "deepseek/deepseek-r1-0528:free", name: "DeepSeek R1", description: "The Reasoning Powerhouse", icon: <Brain className="w-4 h-4" /> },
    { id: "meta-llama/llama-3.3-70b-instruct:free", name: "Llama 3.3 70B", description: "Balanced & Versatile", icon: <Shield className="w-4 h-4" /> },
    { id: "qwen/qwen3-coder:free", name: "Qwen 3 Coder", description: "Advanced Coding Logic", icon: <Layout className="w-4 h-4" /> },
    { id: "google/gemma-3-27b-it:free", name: "Gemma 3 27B", description: "Creative Generalist", icon: <Sparkles className="w-4 h-4" /> },
    { id: "z-ai/glm-4.5-air:free", name: "GLM 4.5 Air", description: "Fast Intelligence", icon: <Zap className="w-4 h-4" /> },
    { id: "mistralai/mistral-small-3.1-24b:free", name: "Mistral Small 3.1", description: "Efficient & Robust", icon: <Shield className="w-4 h-4" /> },
    { id: "stepfun/step-3.5-flash:free", name: "Step 3.5 Flash", description: "Multimodal Speed", icon: <Zap className="w-4 h-4" /> },
    { id: "nvidia/nemotron-3-nano-30b-a3b:free", name: "Nemotron 3 Nano", description: "Compact Logic", icon: <Shield className="w-4 h-4" /> },
    { id: "upstage/solar-pro-3:free", name: "Solar Pro 3", description: "Professional Grade", icon: <Layout className="w-4 h-4" /> },
    { id: "nousresearch/hermes-3-405b-instruct:free", name: "Hermes 3 405B", description: "Peak Performance", icon: <Brain className="w-4 h-4" /> },
    { id: "liquidai/lfm2.5-1.2b-thinking:free", name: "LFM Thinking", description: "Smart & Small", icon: <Brain className="w-4 h-4" /> },
    { id: "deepseek/deepseek-r1:free", name: "DeepSeek R1", description: "Standard Reasoning Powerhouse", icon: <Brain className="w-4 h-4" /> },
    { id: "openai/gpt-oss-120b:free", name: "GPT OSS 120B", description: "Open Source Power", icon: <Layout className="w-4 h-4" /> },
    { id: "openrouter/free:free", name: "OpenRouter Default", description: "Stable Choice", icon: <Sparkles className="w-4 h-4" /> },
  ];

  const activeModel = models.find(m => m.id === selectedModel) || models[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-neutral-500/5 dark:bg-white/5 hover:bg-neutral-500/10 dark:hover:bg-white/10 border border-neutral-200 dark:border-white/10 rounded-xl transition-all text-sm font-medium"
      >
        <span className="text-orange-500 dark:text-orange-400">{activeModel.icon}</span>
        <span className="text-neutral-700 dark:text-gray-200">{activeModel.name}</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 5, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute left-0 top-full z-[100] w-72 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-white/10 rounded-2xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.15)] dark:shadow-2xl backdrop-blur-xl max-h-[350px] overflow-y-auto custom-scrollbar mt-2"
            >
              {models.map((model) => (
                <button
                  key={model.id}
                  onClick={() => {
                    onSelect(model.id);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full flex flex-col items-start p-2 rounded-xl transition-all text-left mb-1 last:mb-0",
                    selectedModel === model.id
                      ? "bg-orange-500 dark:bg-orange-600 text-white"
                      : "hover:bg-neutral-100 dark:hover:bg-white/5 text-neutral-500 dark:text-gray-400 hover:text-neutral-900 dark:hover:text-white"
                  )}
                >
                  <div className="flex items-center gap-2 text-[13px] font-semibold">
                    {model.icon}
                    {model.name}
                  </div>
                  <div className={cn("text-[10px] ml-6", selectedModel === model.id ? "text-orange-50" : "text-neutral-400 dark:text-gray-500")}>
                    {model.description}
                  </div>
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function PromptGeneratorPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("google/gemini-2.0-flash-exp:free");
  const [copyStatus, setCopyStatus] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const userObj = await getCurrentUser();
      setUser(userObj);
    };
    fetchUser();
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
    router.push("/");
  };

  const handleProtectedLink = (e: React.MouseEvent, href: string) => {
    if (!user) {
      e.preventDefault();
      router.push("/login");
    }
  };

  // Status steps for loading
  const [currentStep, setCurrentStep] = useState(0);
  const steps = [
    "Analyzing objective...",
    "Defining persona...",
    "Engineering constraints...",
    "Finalizing architecture..."
  ];

  useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setCurrentStep(prev => (prev + 1) % steps.length);
      }, 1500);
    } else {
      setCurrentStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
    }
  }, [topic]);

  async function handleGenerate(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);

    if (!topic.trim()) {
      setError("Please enter a topic to generate a prompt for.");
      return;
    }

    setLoading(true);
    setGeneratedPrompt(null);

    try {
      const res = await authFetch("/api/generate-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, model: selectedModel }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }

      setGeneratedPrompt(data.prompt);
    } catch (err: any) {
      setError(err?.message || "Failed to generate prompt. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopyStatus(true);
      setTimeout(() => setCopyStatus(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }

  async function handleDownload() {
    if (!generatedPrompt) return;
    try {
      const blob = new Blob([generatedPrompt], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `optimized-prompt.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download:', err);
    }
  }

  const formatPrompt = (prompt: string) => {
    return prompt.split('\n').map((line, index) => {
      const trimmedLine = line.trim();
      if (trimmedLine.startsWith('# ')) {
        return <h2 key={index} className="text-3xl font-black dark:text-white text-neutral-900 mb-6 mt-10 tracking-tight">{trimmedLine.replace('# ', '')}</h2>;
      } else if (trimmedLine.startsWith('## ')) {
        return <h3 key={index} className="text-xl font-bold text-orange-600 dark:text-orange-400 mb-4 mt-8 flex items-center gap-2">
          <span className="w-1.5 h-6 bg-orange-500/50 rounded-full" />
          {trimmedLine.replace('## ', '')}
        </h3>;
      } else if (trimmedLine.startsWith('### ')) {
        return <h4 key={index} className="text-lg font-semibold dark:text-white/90 text-neutral-800 mb-3 mt-6">{trimmedLine.replace('### ', '')}</h4>;
      } else if (trimmedLine.startsWith('**') && trimmedLine.endsWith('**')) {
        return <p key={index} className="text-sm font-mono text-neutral-500 dark:text-gray-500 uppercase tracking-widest mb-4">{trimmedLine.replace(/\*\*/g, '')}</p>;
      } else if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
        return <li key={index} className="dark:text-gray-300 text-neutral-600 mb-2 ml-4 list-none flex gap-3">
          <span className="text-orange-500 mt-1 flex-shrink-0">•</span>
          <span>{trimmedLine.replace(/^[-*]\s*/, '')}</span>
        </li>;
      } else if (trimmedLine.startsWith('---')) {
        return <hr key={index} className="dark:border-white/10 border-neutral-200 my-10" />;
      } else if (trimmedLine === '') {
        return <div key={index} className="h-4" />;
      } else {
        return <p key={index} className="dark:text-gray-300 text-neutral-600 mb-4 leading-relaxed font-light text-lg">{line}</p>;
      }
    });
  };

  return (
    <div className={pageShell}>
      <MainNavbar
        user={user}
        onSignOut={handleSignOut}
        onProtectedLink={handleProtectedLink}
      />
      <PageBackdrop height={680} />

      <main className="relative mx-auto max-w-4xl px-5 pb-24 pt-32 sm:pt-36">
        <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <HeroPill>AI prompt generator</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Turn an idea into the <span className={`${gradientText} sm:whitespace-nowrap`}>perfect prompt.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Describe what you want, and get an expertly structured prompt engineered for precise results from any AI model.
          </p>
        </motion.header>

        {/* Input */}
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="relative z-30 mt-10" aria-label="Describe your prompt">
          <div className={`${surface} p-4 shadow-[0_24px_70px_-35px_rgba(0,0,0,0.25)] sm:p-5 dark:shadow-none`}>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400"><MessageSquare className="h-4 w-4" /></span>
                <h2 className="text-sm font-semibold">What should the prompt do?</h2>
              </div>
              <ModelPicker selectedModel={selectedModel} onSelect={setSelectedModel} />
            </div>

            <textarea
              ref={textareaRef}
              placeholder="Describe your goal, e.g. 'A research assistant for quantum physics'"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={loading}
              aria-label="Describe your goal"
              className="custom-scrollbar mt-4 min-h-[110px] w-full resize-none rounded-2xl border border-zinc-200/80 bg-zinc-50/60 px-4 py-3 text-base leading-relaxed text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white dark:border-white/[0.06] dark:bg-black/20 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/20 dark:focus:bg-black/30"
            />

            <div className="mt-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-orange-500" /> Powered by OpenRouter</span>
                <span className="h-3 w-px bg-zinc-200 dark:bg-white/10" aria-hidden />
                <span className="font-mono">8K+ context</span>
              </div>
              <Button onClick={handleGenerate} disabled={loading || !topic.trim()} className={`${primaryButton} group h-auto`}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> {steps[currentStep]}</>
                ) : (
                  <>Generate prompt <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></>
                )}
              </Button>
            </div>
          </div>

          {error && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex justify-center">
              <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-600 dark:text-red-400">
                <X className="h-4 w-4" /> {error}
              </div>
            </motion.div>
          )}
        </motion.section>

        {/* Output */}
        <AnimatePresence mode="wait">
          {generatedPrompt ? (
            <motion.section key="result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="mt-10" aria-label="Generated prompt">
              <div className={`${surface} overflow-hidden text-left`}>
                <div className="h-1 bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500" />
                <div className="flex flex-col items-stretch justify-between gap-3 border-b border-zinc-200/80 px-4 py-4 sm:flex-row sm:items-center sm:px-6 dark:border-white/[0.06]">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400"><Wand2 className="h-4 w-4" /></span>
                    <div>
                      <h3 className="text-sm font-semibold">Your prompt</h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">Copy it into any AI chat, or save it as a file</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button type="button" onClick={handleGenerate} className={`${secondaryButton} px-2.5`} title="Regenerate" aria-label="Regenerate">
                      <RefreshCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className={cn(secondaryButton, copyStatus && "border-emerald-600 bg-emerald-600 text-white hover:text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:text-zinc-950")}
                    >
                      {copyStatus ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copyStatus ? "Copied" : "Copy"}
                    </button>
                    <button type="button" onClick={handleDownload} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90">
                      <Download className="h-4 w-4" /> Save
                    </button>
                  </div>
                </div>
                <div className="custom-scrollbar max-h-[60vh] overflow-y-auto px-5 py-6 text-left selection:bg-orange-500/40 md:max-h-[70vh] md:px-10 md:py-8">
                  <div className="prose prose-orange max-w-none text-sm md:text-base dark:prose-invert">
                    {formatPrompt(generatedPrompt)}
                  </div>
                </div>
              </div>
            </motion.section>
          ) : !loading && (
            <motion.div key="suggestions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 text-center">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">Try one of these</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "Senior Software Architect for Microservices",
                  "Ghostwriter for a Cyberpunk Sci-Fi Novel",
                  "Expert SEO Consultant for E-commerce",
                  "Advanced Python Educator for Kids"
                ].map((s) => (
                  <button key={s} type="button" onClick={() => setTopic(s)} className={chipClass(false)}>
                    <Sparkles className="h-3.5 w-3.5 text-orange-500" /> {s}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
