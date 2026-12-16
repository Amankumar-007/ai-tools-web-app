"use client";

import { useTheme } from 'next-themes';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from '@/components/PageTransitionLink';
import {
  ReactFlow, useNodesState, useEdgesState, MiniMap, Controls,
  Background, BackgroundVariant, Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, Check, ChevronLeft, Clock3, Copy, ExternalLink, LayoutGrid, List, Loader2, Map, Plus, Target, X, Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import TopicNode from './TopicNode';
import AiToolNotice from '@/components/AiToolNotice';
import { postAiTool } from '@/lib/ai-tool-request';
import { duration, MAX_GOAL_CHARS, ROADMAP_AIMS, ROADMAP_HOURS, ROADMAP_LEVELS, schedule, stepHours, totalWeeks, type Roadmap } from '@/lib/ai/roadmap-model';
import { useDraft } from '@/lib/use-draft';
import ToolPageNavbar from '@/components/ToolPageNavbar';
import { fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, primaryButton, surface } from '@/components/ui/page-chrome';

type Direction = 'TB' | 'LR';

const STORAGE_KEY = 'tomato_roadmap_last_v1';
const DONE_KEY = 'tomato_roadmap_done_v1';
const examples = [
  { title: 'Full-stack development', detail: 'Build and deploy a real web app', prompt: 'Become a full-stack web developer and build production-ready apps' },
  { title: 'Data analytics', detail: 'Go from spreadsheets to dashboards', prompt: 'Learn data analytics from beginner to job-ready with practical projects' },
  { title: 'AI agents', detail: 'Design useful automated workflows', prompt: 'Learn to build reliable AI agents and automation workflows' },
  { title: 'Product design', detail: 'Research, prototype, and test', prompt: 'Become a product designer with a strong UX portfolio' },
];
const nodeTypes = { topic: TopicNode, checkpoint: TopicNode };

function layoutRoadmap(roadmap: Roadmap, direction: Direction) {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({ rankdir: direction, nodesep: 42, ranksep: 82, marginx: 40, marginy: 40 });
  const nodeWidth = 292;
  const nodeHeight = 200;
  roadmap.nodes.forEach((step) => graph.setNode(String(step.id), { width: nodeWidth, height: nodeHeight }));
  roadmap.edges.forEach((edge) => {
    if (graph.hasNode(String(edge.source)) && graph.hasNode(String(edge.target))) graph.setEdge(String(edge.source), String(edge.target));
  });
  dagre.layout(graph);
  const nodes = roadmap.nodes.map((step, index) => {
    const point = graph.node(String(step.id));
    return {
      id: String(step.id),
      type: step.type === 'checkpoint' ? 'checkpoint' : 'topic',
      position: { x: point.x - nodeWidth / 2, y: point.y - nodeHeight / 2 },
      targetPosition: direction === 'LR' ? Position.Left : Position.Top,
      sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
      data: { ...step, stepNumber: index + 1, direction },
    };
  });
  const ids = new Set(nodes.map((node) => node.id));
  const edges = roadmap.edges.filter((edge) => ids.has(String(edge.source)) && ids.has(String(edge.target))).map((edge, index) => ({
    id: edge.id || `edge-${index}`, source: String(edge.source), target: String(edge.target),
    type: 'smoothstep', style: { stroke: '#a1a1aa', strokeWidth: 1.8 },
  }));
  return { nodes, edges };
}

function roadmapMarkdown(roadmap: Roadmap, hoursPerWeek: number, done: string[]) {
  const weeks = schedule(roadmap.nodes, hoursPerWeek);
  return [
    `# ${roadmap.title}`,
    roadmap.description || '',
    `Level: ${roadmap.level || 'All levels'}  |  Pace: ${hoursPerWeek} hours a week, ${duration(totalWeeks(roadmap.nodes, hoursPerWeek))}`,
    ...roadmap.nodes.flatMap((step, index) => [
      `## ${done.includes(String(step.id)) ? '[x]' : '[ ]'} ${index + 1}. ${step.label}`,
      `Week ${weeks[index].from}${weeks[index].to > weeks[index].from ? `-${weeks[index].to}` : ''}, about ${stepHours(step)} hours`,
      step.description || '',
      step.outcome ? `**Outcome:** ${step.outcome}` : '',
      step.check ? `**Ready to move on?** ${step.check}` : '',
      ...(step.skills?.length ? ['**Skills**', ...step.skills.map((item) => `- ${item}`)] : []),
      ...(step.projects?.length ? ['**Projects**', ...step.projects.map((item) => `- ${item}`)] : []),
      ...(step.resources?.length ? ['**Resources**', ...step.resources.map((item) => `- [${item.title}](${item.url})`)] : []),
    ]),
  ].filter(Boolean).join('\n\n');
}

export default function RoadmapGeneratorPage() {
  const { resolvedTheme } = useTheme();
  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [prompt, setPrompt] = useDraft('tomato_roadmap_goal');
  const [level, setLevel] = useState<string>('Beginner');
  const [aim, setAim] = useState<string>(ROADMAP_AIMS[0]);
  const [hours, setHours] = useState<number>(5);
  const [done, setDone] = useState<string[]>([]);
  const [direction, setDirection] = useState<Direction>('TB');
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [flowKey, setFlowKey] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Roadmap;
      if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) return;
      const layout = layoutRoadmap(parsed, 'TB');
      setRoadmap(parsed);
      if (ROADMAP_HOURS.some((h) => h === parsed.hoursPerWeek)) setHours(parsed.hoursPerWeek!);
      const finished: unknown = JSON.parse(localStorage.getItem(DONE_KEY) || '[]');
      if (Array.isArray(finished)) setDone(finished.map(String));
      setNodes(layout.nodes);
      setEdges(layout.edges);
      setFlowKey((key) => key + 1);
    } catch { /* A damaged saved plan should not prevent a new one. */ }
  }, [setEdges, setNodes]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const selectedStep = useMemo(() => roadmap?.nodes.find((step) => String(step.id) === selectedStepId) || null, [roadmap, selectedStepId]);
  const weeks = useMemo(() => (roadmap ? schedule(roadmap.nodes, hours) : []), [roadmap, hours]);
  const weekLabel = (index: number) => weeks[index] ? `Week ${weeks[index].from}${weeks[index].to > weeks[index].from ? `-${weeks[index].to}` : ''}` : '';
  const doneCount = roadmap ? roadmap.nodes.filter((step) => done.includes(String(step.id))).length : 0;
  const nextStep = roadmap?.nodes.find((step) => !done.includes(String(step.id)));
  const projectCount = useMemo(() => roadmap?.nodes.reduce((count, step) => count + (step.projects?.length || 0), 0) || 0, [roadmap]);

  // The map shows which steps are finished.
  useEffect(() => {
    setNodes((current) => current.map((node) => ({ ...node, data: { ...node.data, done: done.includes(node.id) } })));
  }, [done, flowKey, setNodes]);

  const saveDone = (next: string[]) => {
    setDone(next);
    try { localStorage.setItem(DONE_KEY, JSON.stringify(next)); } catch { /* progress still shows until the page closes */ }
  };
  const toggleDone = (id: string) => saveDone(done.includes(id) ? done.filter((item) => item !== id) : [...done, id]);

  const generateRoadmap = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const goal = prompt.trim();
    if (!goal || isLoading) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setError(null);
    try {
      const { roadmap: next } = await postAiTool<{ roadmap: Roadmap }>('/api/roadmap', { goal, level, aim, hoursPerWeek: hours }, controller.signal);
      saveDone([]);
      const layout = layoutRoadmap(next, direction);
      setNodes(layout.nodes);
      setEdges(layout.edges);
      setRoadmap(next);
      setSelectedStepId(null);
      setFlowKey((key) => key + 1);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { toast.info('Your plan is ready, but this browser could not save it.'); }
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setIsLoading(false);
    }
  };

  const changeDirection = () => {
    if (!roadmap) return;
    const next: Direction = direction === 'TB' ? 'LR' : 'TB';
    const layout = layoutRoadmap(roadmap, next);
    setNodes(layout.nodes);
    setEdges(layout.edges);
    setDirection(next);
    setFlowKey((key) => key + 1);
  };

  const startNew = () => {
    abortRef.current?.abort();
    setRoadmap(null);
    setNodes([]);
    setEdges([]);
    setPrompt('');
    setSelectedStepId(null);
    setShowMobilePanel(false);
    setError(null);
    saveDone([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* The in-memory plan is still cleared. */ }
    window.setTimeout(() => inputRef.current?.focus(), 0);
  };

  const selectStep = (id: string) => { setSelectedStepId(id); setShowMobilePanel(true); };
  const copyPlan = async () => {
    if (!roadmap) return;
    try { await navigator.clipboard.writeText(roadmapMarkdown(roadmap, hours, done)); toast.success('Roadmap copied'); }
    catch { toast.error('Could not copy the roadmap.'); }
  };
  const downloadPlan = () => {
    if (!roadmap) return;
    const url = URL.createObjectURL(new Blob([roadmapMarkdown(roadmap, hours, done)], { type: 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${roadmap.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'roadmap'}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (!roadmap) return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>
      <main className="relative mx-auto max-w-3xl px-5 pb-24 pt-32 sm:pt-36">
        <HeroPill>Roadmap studio · your next step starts here</HeroPill>
        <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">A clear path from curious <span className={gradientText}>to capable.</span></h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">Tell us what you want to learn. Get a visual plan with practical skills, projects, outcomes, and resources for every step.</p>
        <form onSubmit={generateRoadmap} className={`${surface} mt-10 p-4 sm:p-6`}>
          <label htmlFor="roadmap-goal" className="block text-sm font-semibold">What do you want to learn?</label>
          <input ref={inputRef} id="roadmap-goal" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={MAX_GOAL_CHARS} placeholder="e.g. Build AI agents, learn Python, become a product designer..." className={`${fieldClass} mt-3 py-3`} />
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Starting level<select value={level} onChange={(event) => setLevel(event.target.value)} className={`${fieldClass} mt-1 cursor-pointer dark:[color-scheme:dark]`}>{ROADMAP_LEVELS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Why you are learning<select value={aim} onChange={(event) => setAim(event.target.value)} className={`${fieldClass} mt-1 cursor-pointer dark:[color-scheme:dark]`}>{ROADMAP_AIMS.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Time available<select value={hours} onChange={(event) => setHours(Number(event.target.value))} className={`${fieldClass} mt-1 cursor-pointer dark:[color-scheme:dark]`}>{ROADMAP_HOURS.map((item) => <option key={item} value={item}>{item} hours a week</option>)}</select></label>
          </div>
          <button type="submit" disabled={!prompt.trim() || isLoading} className={`${primaryButton} mt-5 w-full py-3`}>{isLoading ? <Loader2 size={17} className="animate-spin" /> : <Zap size={17} />}{isLoading ? 'Planning steps and checking links...' : 'Generate roadmap'}<ArrowRight size={17} /></button>
          {isLoading && <p className="mt-3 text-center text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">This takes 15 to 60 seconds.</p>}
          <AiToolNotice error={error} onRetry={() => void generateRoadmap()} className="mt-4" />
        </form>
        <div className="mt-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Start with an idea</p>
          <div className="grid gap-3 sm:grid-cols-2">{examples.map((example) => <button key={example.title} type="button" onClick={() => { setPrompt(example.prompt); inputRef.current?.focus(); }} className={`${surface} group p-4 text-left transition-colors hover:border-zinc-300 dark:hover:border-white/15`}><span className="flex items-center justify-between text-sm font-semibold">{example.title}<ArrowRight size={16} className="text-zinc-400 transition group-hover:translate-x-1 group-hover:text-orange-500" /></span><span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">{example.detail}</span></button>)}</div>
        </div>
        <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400"><span className="flex items-center gap-1.5"><Target size={14} className="text-orange-500" /> Actionable milestones</span><span className="flex items-center gap-1.5"><Check size={14} className="text-orange-500" /> Hands-on projects</span><span className="flex items-center gap-1.5"><BookOpen size={14} className="text-orange-500" /> Links checked before you see them</span></div>
      </main>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-zinc-50 font-sans text-zinc-900 dark:bg-[#09090b] dark:text-zinc-100">
      <header className="z-10 shrink-0 border-b border-zinc-200 bg-white/80 backdrop-blur-xl px-4 py-3 dark:border-white/[0.07] dark:bg-[#09090b]/90 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="Back to home" className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/[0.06]"><ArrowLeft size={17} /></Link>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white"><Map size={18} /></span>
            <div><p className="text-sm font-semibold leading-4">Roadmap Studio</p><p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Turn a goal into a plan</p></div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={copyPlan} title="Copy roadmap" aria-label="Copy roadmap" className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/[0.06]"><Copy size={16} /></button>
            <button type="button" onClick={downloadPlan} className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/[0.06]"><ArrowDownToLine size={16} /> <span className="hidden sm:inline">Export</span></button>
            <button type="button" onClick={startNew} className="flex items-center gap-2 rounded-xl bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"><Plus size={16} /> New plan</button>
          </div>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-3 dark:border-white/[0.07] dark:bg-[#09090b] sm:px-6">
          <div className="min-w-0"><h1 className="truncate text-base font-semibold sm:text-lg">{roadmap.title}</h1><p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{roadmap.nodes.length} steps · {projectCount} projects · {duration(totalWeeks(roadmap.nodes, hours))} at {hours} hours a week</p></div>
          <div className="flex items-center gap-2"><button type="button" onClick={changeDirection} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/[0.06]"><LayoutGrid size={15} /> {direction === 'TB' ? 'Horizontal' : 'Vertical'}</button><button type="button" onClick={() => { setSelectedStepId(null); setShowMobilePanel(true); }} className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/[0.06] lg:hidden"><List size={15} /> Steps</button></div>
        </div>
        <div className="relative flex min-h-0 flex-1">
          <div className="min-w-0 flex-1 bg-zinc-50 dark:bg-[#09090b]">
            <ReactFlow key={flowKey} nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} nodesConnectable={false} nodesDraggable={false} edgesFocusable={false} onNodeClick={(_, node) => selectStep(node.id)} nodeTypes={nodeTypes} colorMode={resolvedTheme === 'dark' ? 'dark' : 'light'} fitView fitViewOptions={{ padding: 0.18, maxZoom: 1, ...(window.innerWidth < 640 ? { nodes: nodes.slice(0, 2) } : {}) }} minZoom={0.2} maxZoom={1.5} className="bg-zinc-50 dark:bg-[#09090b]">
              <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} color="#d4d4d8" />
              <Controls className="!overflow-hidden !rounded-xl !border !border-zinc-200 !bg-white !shadow-sm dark:!border-zinc-700 dark:!bg-zinc-900" />
              <MiniMap pannable zoomable className="max-sm:!hidden !rounded-xl !border !border-zinc-200 !bg-white !shadow-sm dark:!border-zinc-700 dark:!bg-zinc-900" nodeColor={(node) => node.type === 'checkpoint' ? '#f59e0b' : '#f97316'} maskColor="rgba(161,161,170,0.25)" />
            </ReactFlow>
          </div>
          <aside className={`${showMobilePanel ? 'absolute inset-0 z-20 flex' : 'hidden'} w-full flex-col overflow-y-auto border-l border-zinc-200 bg-white dark:border-white/[0.07] dark:bg-zinc-900 lg:relative lg:inset-auto lg:flex lg:w-[360px]`} aria-label="Roadmap steps">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-4 dark:border-white/[0.07] dark:bg-zinc-900"><div><p className="text-sm font-semibold">{selectedStep ? 'Step details' : 'Your learning path'}</p><p className="text-xs text-zinc-500 dark:text-zinc-400">{selectedStep ? 'What to learn and build' : 'Select a step to see more'}</p></div><button type="button" onClick={() => setShowMobilePanel(false)} aria-label="Close steps" className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-white/[0.06] lg:hidden"><X size={18} /></button></div>
            {selectedStep ? <div className="p-5">
              <button type="button" onClick={() => setSelectedStepId(null)} className="mb-5 flex items-center gap-1 text-xs font-medium text-orange-600 hover:underline dark:text-orange-400"><ChevronLeft size={15} /> All steps</button>
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700 dark:bg-orange-500/10 dark:text-orange-300">{[selectedStep.level, weekLabel(roadmap.nodes.indexOf(selectedStep)), `${stepHours(selectedStep)} hours`].filter(Boolean).join(' · ')}</span>
              <h2 className="mt-3 text-xl font-semibold leading-7">{selectedStep.label}</h2>
              {selectedStep.description && <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-300">{selectedStep.description}</p>}
              <button type="button" aria-pressed={done.includes(String(selectedStep.id))} onClick={() => toggleDone(String(selectedStep.id))} className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${done.includes(String(selectedStep.id)) ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'border border-zinc-200 hover:bg-zinc-50 dark:border-white/10 dark:hover:bg-white/[0.06]'}`}><Check size={16} /> {done.includes(String(selectedStep.id)) ? 'Done' : 'Mark as done'}</button>
              {selectedStep.outcome && <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Outcome</p><p className="mt-2 text-sm text-emerald-900 dark:text-emerald-100">{selectedStep.outcome}</p></div>}
              {selectedStep.skills?.length ? <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Skills to learn</h3><ul className="mt-3 space-y-2">{selectedStep.skills.map((skill, index) => <li key={`${skill}-${index}`} className="flex gap-2 text-sm text-zinc-700 dark:text-zinc-200"><Check size={15} className="mt-0.5 shrink-0 text-orange-500" />{skill}</li>)}</ul></section> : null}
              {selectedStep.projects?.length ? <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Build to practice</h3><ul className="mt-3 space-y-2">{selectedStep.projects.map((project, index) => <li key={`${project}-${index}`} className="rounded-xl border border-zinc-200 p-3 text-sm text-zinc-700 dark:border-white/10 dark:text-zinc-200">{project}</li>)}</ul></section> : null}
              {selectedStep.resources?.length ? <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Resources</h3><div className="mt-3 space-y-2">{selectedStep.resources.filter((resource) => /^https?:\/\//.test(resource.url)).map((resource, index) => <a key={`${resource.url}-${index}`} href={resource.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 p-3 text-sm text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/[0.06]"><span className="min-w-0 truncate">{resource.title}</span><span className="flex shrink-0 items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">{resource.verified === false && 'Search'}<ExternalLink size={14} /></span></a>)}</div></section> : null}
              {selectedStep.check && <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Ready to move on?</h3><p className="mt-3 text-sm leading-6 text-zinc-700 dark:text-zinc-200">{selectedStep.check}</p></section>}
            </div> : <div className="p-4"><p className="mb-4 text-sm leading-6 text-zinc-600 dark:text-zinc-300">{roadmap.description || 'Work through these steps at your own pace.'}</p>
              <div className="mb-5 rounded-xl border border-zinc-200 p-4 dark:border-white/10">
                <div className="flex items-baseline justify-between text-sm"><span className="font-semibold">{doneCount === roadmap.nodes.length ? 'All steps done' : `${doneCount} of ${roadmap.nodes.length} steps done`}</span><span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">{Math.round((doneCount / roadmap.nodes.length) * 100)}%</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]" role="progressbar" aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={roadmap.nodes.length} aria-label="Steps done"><div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500 transition-[width] duration-300" style={{ width: `${(doneCount / roadmap.nodes.length) * 100}%` }} /></div>
                {nextStep && <button type="button" onClick={() => selectStep(String(nextStep.id))} className="mt-3 text-left text-xs font-medium text-orange-600 hover:underline dark:text-orange-400">Next: {nextStep.label}</button>}
                <label className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400"><span className="flex items-center gap-1.5"><Clock3 size={13} /> Your pace</span><select value={hours} onChange={(event) => setHours(Number(event.target.value))} className="cursor-pointer rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200">{ROADMAP_HOURS.map((item) => <option key={item} value={item}>{item} hours a week</option>)}</select></label>
              </div><div className="space-y-1">{roadmap.nodes.map((step, index) => <button key={String(step.id)} type="button" onClick={() => selectStep(String(step.id))} className="flex w-full items-start gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-zinc-50 dark:hover:bg-white/[0.06]"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-xs font-semibold text-white">{done.includes(String(step.id)) ? <Check size={14} aria-label="Done" /> : index + 1}</span><span className="min-w-0 flex-1"><span className={`block text-sm font-medium leading-5 ${done.includes(String(step.id)) ? 'text-zinc-400 line-through dark:text-zinc-500' : ''}`}>{step.label}</span><span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">{weekLabel(index)} · {stepHours(step)} hours{step.level ? ` · ${step.level}` : ''}</span></span><ArrowRight size={15} className="mt-1 shrink-0 text-zinc-400" /></button>)}</div></div>}
          </aside>
        </div>
      </main>
    </div>
  );
}
