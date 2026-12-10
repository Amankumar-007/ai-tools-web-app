"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { motionReveal } from "@/lib/motion";
import { Copy, Download, Play, Check, Search, Mail, MessageCircle, Database, FileText, Users, Calendar, Settings, Globe, Brain, Code, Folder, Send, X, Sparkles, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import ToolPageNavbar from "@/components/ToolPageNavbar";
import ExplainDialog from "@/components/n8n/ExplainDialog";
import TemplateFinder from "@/components/n8n/TemplateFinder";
import { chipClass, chipCount, chipRow, EmptyState, fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, secondaryButton, SectionHeading, stickyBar, surface } from "@/components/ui/page-chrome";
import { getAllTemplates, getTemplateContent, ParsedTemplate } from "@/lib/n8n-templates";


const categories = [
  "All",
  "AI & LLMs",
  "AI Research & Data Analysis",
  "Communication",
  "CMS",
  "Database & Storage",
  "DevOps",
  "Document Processing",
  "Email Automation",
  "Forms & Surveys",
  "Google Workspace",
  "HR & Recruitment",
  "Other",
  "Productivity",
  "Social Media"
];

const categoryIcons: Record<string, LucideIcon> = {
  "All": Folder,
  "AI & LLMs": Brain,
  "AI Research & Data Analysis": Brain,
  "Communication": MessageCircle,
  "CMS": Globe,
  "Database & Storage": Database,
  "DevOps": Code,
  "Document Processing": FileText,
  "Email Automation": Mail,
  "Forms & Surveys": FileText,
  "Google Workspace": Settings,
  "HR & Recruitment": Users,
  "Other": Settings,
  "Productivity": Calendar,
  "Social Media": Send
};

export default function N8nTemplatesPage() {
  const [templates, setTemplates] = useState<ParsedTemplate[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<ParsedTemplate[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [copiedTemplate, setCopiedTemplate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [explained, setExplained] = useState<ParsedTemplate | null>(null);

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const templateData = await getAllTemplates();
        setTemplates(templateData);
        setFilteredTemplates(templateData);
      } catch (error) {
        console.error('Error loading templates:', error);
        toast.error('Could not load the templates. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    };

    loadTemplates();
  }, []);

  useEffect(() => {
    let filtered = templates;

    // Filter by category
    if (selectedCategory !== "All") {
      filtered = filtered.filter(template =>
        template.category === selectedCategory ||
        template.tags.includes(selectedCategory)
      );
    }

    // Filter by search query
    if (searchQuery.trim()) {
      // Every word must appear somewhere, in any order: "gmail sheets" finds "Save Gmail to Google Sheets".
      const words = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
      filtered = filtered.filter(template => {
        const text = [template.name, template.description, template.category, ...template.tags, ...(template.integrations ?? [])].join(" ").toLowerCase();
        return words.every(word => text.includes(word));
      });
    }

    setFilteredTemplates(filtered);
  }, [selectedCategory, searchQuery, templates]);

  const handleCopyTemplate = async (template: ParsedTemplate) => {
    try {
      const text = getTemplateContent(template);
      // Safari only allows copying inside the tap itself, so hand the clipboard a promise instead of waiting first.
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((value) => new Blob([value], { type: 'text/plain' })) })]);
      } else {
        await navigator.clipboard.writeText(await text);
      }
      setCopiedTemplate(template.id);
      toast.success('Template copied. Paste it into your n8n canvas.');

      setTimeout(() => setCopiedTemplate(null), 2000);
    } catch (error) {
      console.error('Error copying template:', error);
      toast.error('Could not copy the template. Try Download instead.');
    }
  };

  const handleDownloadTemplate = async (template: ParsedTemplate) => {
    let content: string;
    try {
      content = await getTemplateContent(template);
    } catch (error) {
      console.error('Error downloading template:', error);
      toast.error('Could not download the template.');
      return;
    }

    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = template.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success('Template downloaded.');
  };

  // The hero and the "how to use" guide are static, so they render straight
  // away instead of sitting behind the templates fetch. Previously the whole
  // page was replaced by a spinner until the client finished loading, which
  // meant crawlers only ever saw the spinner — no <h1> and almost no text.
  const countFor = (category: string) => category === "All" ? templates.length : templates.filter((t) => t.category === category || t.tags.includes(category)).length;
  const STEPS = [
    { title: "Choose a template", text: "Browse the collection of AI automation templates and find the one that fits your needs." },
    { title: "Copy and import", text: "Copy the template JSON, then paste it into your n8n canvas or import the downloaded file." },
    { title: "Configure and run", text: "Connect your accounts and API keys, test it once, then activate the workflow." },
  ];

  return (
    <div className={pageShell}>
      <PageBackdrop height={700} />
      <div className="relative"><ToolPageNavbar /></div>

      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">
        <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={motionReveal} className="mx-auto max-w-3xl text-center">
          <HeroPill>Free n8n workflow library{templates.length ? ` · ${templates.length} templates` : ""}</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            n8n AI <span className={gradientText}>automation templates</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Professional n8n workflows, templates, and AI agents created by The Recap AI community.
            Automate your business with cutting-edge AI workflows.
          </p>
        </motion.header>

        <TemplateFinder templates={templates} onExplain={setExplained} onCopy={handleCopyTemplate} />

        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...motionReveal, delay: 0.1 }} className="mt-14" aria-labelledby="how-heading">
          <h2 id="how-heading" className="sr-only">How to use n8n templates</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className={`${surface} p-6`}>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-sm font-semibold text-white">{i + 1}</span>
                <h3 className="mt-5 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </motion.section>

        <section aria-label="Find templates" className={`${stickyBar} mt-16`}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
            <input type="search" placeholder="Search templates, apps or tags" aria-label="Search templates" className={`${fieldClass} pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden`} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            {searchQuery && <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"><X className="h-4 w-4" /></button>}
          </div>
          <div className={`${chipRow} mt-2.5`} role="group" aria-label="Template categories">
            {categories.map((category) => {
              const Icon = categoryIcons[category] || Folder;
              const on = selectedCategory === category;
              return (
                <button key={category} type="button" aria-pressed={on} onClick={() => setSelectedCategory(category)} className={chipClass(on)}>
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {category}
                  {!loading && <span className={chipCount(on)}>{countFor(category)}</span>}
                </button>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="templates-heading">
          <SectionHeading
            eyebrow="Browse the library"
            id="templates-heading"
            title={selectedCategory === "All" ? "All templates" : selectedCategory}
            aside={loading ? "Loading…" : `${filteredTemplates.length} ${filteredTemplates.length === 1 ? "template" : "templates"}`}
          />

          {loading && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading templates">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className={`${surface} h-56 animate-pulse`} />)}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map((template, index) => {
              const CategoryIcon = categoryIcons[template.category] || Folder;
              const copied = copiedTemplate === template.id;
              return (
                <motion.article
                  key={template.path ?? template.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...motionReveal, delay: Math.min(index, 6) * 0.035 }}
                  className={`${surface} flex h-full flex-col p-6 transition-colors hover:border-zinc-300 dark:hover:border-white/[0.14]`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400"><CategoryIcon className="h-5 w-5" /></span>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">{template.category}</span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold leading-snug">{template.name}</h3>
                  <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{template.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(template.integrations?.length ? template.integrations : template.tags).slice(0, 4).map((tag) => (
                      <span key={tag} className="rounded-md border border-zinc-200/80 px-2 py-0.5 text-[11px] text-zinc-500 dark:border-white/[0.08] dark:text-zinc-400">{tag}</span>
                    ))}
                    {template.nodeCount ? <span className="rounded-md px-1.5 py-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{template.nodeCount} nodes</span> : null}
                  </div>

                  <div className="mt-auto flex gap-2 pt-5">
                    <button type="button" title="Copy the workflow JSON" onClick={() => handleCopyTemplate(template)}
                      className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${copied ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950' : 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200'}`}>
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button type="button" onClick={() => setExplained(template)} className={`${secondaryButton} px-3`} aria-label={`Explain ${template.name}`}>
                      <Sparkles className="h-4 w-4 text-orange-500" aria-hidden /> Explain
                    </button>
                    <button type="button" onClick={() => handleDownloadTemplate(template)} className={`${secondaryButton} px-3`} aria-label={`Download ${template.name}`} title="Download JSON">
                      <Download className="h-4 w-4" />
                    </button>
                    {template.videoUrl && (
                      <button type="button" onClick={() => window.open(template.videoUrl, '_blank', 'noopener,noreferrer')} className={`${secondaryButton} px-3`} aria-label={`Watch the ${template.name} video`} title="Watch video">
                        <Play className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>

          {!loading && filteredTemplates.length === 0 && (
            <EmptyState title="No templates found" hint="Try another search or category." action={<button type="button" onClick={() => { setSearchQuery(""); setSelectedCategory("All"); }} className={secondaryButton}>Clear filters</button>} />
          )}
        </section>
      </main>

      {explained && <ExplainDialog key={explained.path} template={explained} onClose={() => setExplained(null)} />}
    </div>
  );
}
