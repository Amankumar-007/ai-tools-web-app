import 'server-only';

import { listTemplates, openTemplate, type TemplateInfo } from '@/lib/n8n-library';
import { askAssistant, askAssistantJson, material, MATERIAL_RULE } from './assistant';
import { objList, str, strList } from './json';

/** The AI side of the n8n template library: find the right workflow for a need, and explain one in plain words. */

const STOP = new Set('a an and the to of for in on with my i want need when from into that this it is be me we our each every new then automatically automate automation workflow n8n using use send get make create ai'.split(' '));
const wordsOf = (text: string) => (text.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).filter((word) => !STOP.has(word));

/** The templates most related to the request by plain word matching, so the AI only has to judge a short list. */
export function shortlist(templates: TemplateInfo[], need: string, size = 45): TemplateInfo[] {
  const wanted = [...new Set(wordsOf(need))];
  const scored = templates.map((template) => {
    const title = template.name.toLowerCase();
    const apps = template.integrations.join(' ').toLowerCase();
    const rest = `${template.description} ${template.category} ${template.tags.join(' ')}`.toLowerCase();
    const score = wanted.reduce((sum, word) => sum + (title.includes(word) ? 4 : 0) + (apps.includes(word) ? 3 : 0) + (rest.includes(word) ? 1 : 0), 0);
    return { template, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, size).map((item) => item.template);
}

export interface TemplateMatch { path: string; reason: string; change: string }
export interface FindResult { matches: TemplateMatch[]; summary: string; plan: { node: string; does: string }[]; advice: string[] }

const FIND = `You are TomatoAI, an n8n automation expert. Someone describes what they want to automate. You get a numbered list of ready-made templates.
Answer with ONLY this JSON object:
{"matches":[{"number":0,"reason":"how it covers the need, one sentence","change":"what they must change or add, one sentence"}],"summary":"one sentence restating the automation you understood","plan":[{"node":"n8n node name","does":"what it does in this automation"}],"advice":["..."]}

Rules:
- matches: up to 4 templates that genuinely do this or most of it, best first. Choose only numbers from the list. If none really fits, use [].
- plan: the 3 to 8 nodes, in order, that the ideal workflow needs, beginning with the trigger. Use real n8n node names.
- advice: 1 to 3 practical warnings for this automation (limits, costs, permissions, duplicates, approvals).
${MATERIAL_RULE}`;

export async function findTemplates(need: string, signal?: AbortSignal): Promise<FindResult> {
  const options = shortlist(await listTemplates(), need);
  const list = options.map((t, i) => `${i + 1}. ${t.name} | apps: ${t.integrations.slice(0, 8).join(', ') || 'core nodes'} | ${t.description.slice(0, 160)}`).join('\n');
  const { data } = await askAssistantJson<FindResult>({
    system: FIND, user: `Need:\n${material(need)}\n\nTemplates:\n${list}`,
    task: 'document', temperature: 0.2, maxTokens: 2000, signal,
    shape: (raw) => {
      const plan = objList(raw.plan, 10).map((p) => ({ node: str(p.node, 80), does: str(p.does, 240) })).filter((p) => p.node);
      if (!plan.length || !Array.isArray(raw.matches)) return null;
      const seen = new Set<string>();
      const matches = objList(raw.matches, 4).flatMap((m) => {
        const template = options[Number(m.number) - 1];
        if (!template || seen.has(template.path)) return [];
        seen.add(template.path);
        return [{ path: template.path, reason: str(m.reason, 300), change: str(m.change, 300) }];
      });
      return { matches, summary: str(raw.summary, 300), plan, advice: strList(raw.advice, 3, 300) };
    },
  });
  return data;
}

/** A workflow in a form a model can read: what each node does and how they connect, without layout, ids or long code. */
function describeWorkflow(workflow: any): { text: string; credentials: string[] } {
  const nodes: any[] = Array.isArray(workflow?.nodes) ? workflow.nodes : [];
  const credentials = new Set<string>();
  const trim = (value: unknown): string => {
    const text = JSON.stringify(value, (_key, v) => (typeof v === 'string' && v.length > 220 ? `${v.slice(0, 220)}...` : v)) ?? '';
    return text.length > 500 ? `${text.slice(0, 500)}...` : text;
  };
  const lines = nodes.filter((n) => typeof n?.type === 'string' && !n.type.endsWith('.stickyNote')).slice(0, 60).map((n) => {
    const used = Object.keys(n.credentials ?? {});
    used.forEach((c) => credentials.add(c));
    return `- "${n.name}" (${n.type.split('.').at(-1)})${used.length ? ` needs: ${used.join(', ')}` : ''} settings: ${trim(n.parameters ?? {})}`;
  });
  const links = Object.entries<any>(workflow?.connections ?? {}).slice(0, 80).flatMap(([from, outputs]) =>
    Object.entries<any>(outputs ?? {}).flatMap(([kind, groups]) => (Array.isArray(groups) ? groups.flat() : []).filter(Boolean).map((to: any) => `"${from}" -> "${to.node}"${kind === 'main' ? '' : ` (${kind})`}`)));
  const notes = nodes.filter((n) => typeof n?.type === 'string' && n.type.endsWith('.stickyNote')).map((n) => String(n.parameters?.content ?? '').slice(0, 400)).filter(Boolean).slice(0, 6);
  return { text: `Nodes:\n${lines.join('\n')}\n\nConnections:\n${links.join('\n')}${notes.length ? `\n\nAuthor's notes:\n${notes.join('\n---\n')}` : ''}`, credentials: [...credentials] };
}

const EXPLAIN = `You are TomatoAI, an n8n automation expert helping someone who has never used this workflow. Work only from the workflow you are given; if something depends on their accounts, say so.
Answer in Markdown, starting directly with the content.
${MATERIAL_RULE}`;
const GUIDE = `Explain this workflow under these headings:
### What it does
Two or three plain sentences, with an example of what goes in and what comes out.
### Step by step
A numbered list following the data from the trigger to the end. Name each node in bold and group trivial ones.
### Before you turn it on
The accounts, API keys and credentials to connect, and every setting that must be changed (IDs, sheet names, emails, prompts, URLs), naming the node it is in.
### Test it
How to check it safely with one item, and what a good result looks like.
### Worth knowing
Two or three limits, costs or risks, and one useful change to make it their own.`;

/** The standard explanation is the same for everyone, so it is made once per server instance. */
const explained = new Map<string, string>();

export async function explainTemplate(publicPath: string, question: string, signal?: AbortSignal): Promise<{ answer: string } | null> {
  if (!question && explained.has(publicPath)) return { answer: explained.get(publicPath)! };
  const opened = await openTemplate(publicPath);
  if (!opened) return null;
  const workflow = describeWorkflow(opened.workflow);
  const { text } = await askAssistant({
    system: EXPLAIN,
    user: `${question ? `Answer this question about the workflow, with the exact node and setting to change where that helps:\n${material(question)}` : GUIDE}\n\nWorkflow "${opened.info.name}":\n${material(workflow.text.slice(0, 45_000))}`,
    task: 'document', temperature: 0.2, maxTokens: 3500, signal,
    accept: (answer) => answer.length > (question ? 10 : 300),
  });
  if (!question) explained.set(publicPath, text);
  return { answer: text };
}
