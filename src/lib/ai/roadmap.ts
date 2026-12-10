import 'server-only';

import { askAssistantJson, material, MATERIAL_RULE } from './assistant';
import { checkLink } from './check-links';
import { objList, str, strList } from './json';
import { duration, tidyEdges, totalWeeks, type Roadmap, type RoadmapStep } from './roadmap-model';

const SYSTEM = `You are TomatoAI, an experienced practitioner and mentor who plans learning paths.
Plan a path for the learner's goal and answer with ONLY this JSON object:
{"title":"specific title","description":"2 sentences: what they will be able to do at the end","nodes":[{"id":"1","label":"short step name","type":"topic","level":"Beginner","hours":10,"description":"what to learn and why it matters now","skills":["specific skill"],"projects":["concrete thing to build or do"],"resources":[{"title":"exact name of the resource","type":"docs","url":"https://..."}],"outcome":"what they can do after this step","check":"one question or small task that proves they are ready to move on"}],"edges":[{"source":"1","target":"2"}]}

Rules:
- 8 to 12 nodes in the order they should be done, each building on the one before. Split into parallel branches only where two steps really can be done side by side.
- Start from the learner's current level: never re-teach what that level already knows, and end at a level that fits their aim.
- "type" is "topic", or "checkpoint" for 1 or 2 milestone projects that combine earlier steps.
- "hours" is an honest number of study hours for that step (4 to 40), including the practice.
- 3 to 5 skills, 1 or 2 projects and 2 or 3 resources per node. Projects must be specific ("a budget tracker that stores expenses in SQLite"), not "practice exercises".
- Resources: well-known free ones first (official documentation, freeCodeCamp, YouTube channels, Khan Academy, university courses). "type" is docs, video, course, article or book. Give a URL only if you are sure it exists; otherwise use the site's main page.
- If the goal is not something a person can learn, set "nodes" to [].
${MATERIAL_RULE}`;

function shape(raw: Record<string, unknown>): Roadmap | null {
  const steps: RoadmapStep[] = [];
  const newId = new Map<string, string>();
  for (const node of objList(raw.nodes, 18)) {
    const label = str(node.label, 120);
    if (!label) continue;
    const id = String(steps.length + 1);
    newId.set(str(node.id, 40) || id, id);
    const hours = Number(node.hours);
    steps.push({
      id, label,
      type: str(node.type, 20).toLowerCase() === 'checkpoint' ? 'checkpoint' : 'topic',
      level: str(node.level, 30) || undefined,
      hours: Number.isFinite(hours) && hours > 0 ? Math.min(80, Math.max(1, Math.round(hours))) : undefined,
      description: str(node.description, 600) || undefined,
      skills: strList(node.skills, 8, 140), projects: strList(node.projects, 4, 300),
      resources: objList(node.resources, 4).map((r) => ({ title: str(r.title, 140), type: str(r.type, 20).toLowerCase() || undefined, url: str(r.url, 400) })).filter((r) => r.title),
      outcome: str(node.outcome, 400) || undefined, check: str(node.check, 400) || undefined,
    });
  }
  if (Array.isArray(raw.nodes) && raw.nodes.length === 0) return { title: '', nodes: [], edges: [] };
  // Fewer steps than this is a weak or cut-off answer: let the next model try.
  if (steps.length < 5) return null;
  const edges = objList(raw.edges, 60).map((e) => ({ source: newId.get(str(e.source, 40)) ?? '', target: newId.get(str(e.target, 40)) ?? '' }));
  return { title: str(raw.title, 140) || 'Your learning roadmap', description: str(raw.description, 600) || undefined, nodes: steps, edges: tidyEdges(steps.map((s) => s.id), edges) };
}

export interface RoadmapRequest { goal: string; level: string; aim: string; hoursPerWeek: number; signal?: AbortSignal }

/** A checked roadmap, or null when the goal is not something to learn. */
export async function createRoadmap(o: RoadmapRequest): Promise<Roadmap | null> {
  const { data } = await askAssistantJson({
    system: SYSTEM,
    user: `Learner's goal:\n${material(o.goal)}\n\nCurrent level: ${o.level}\nAim: ${o.aim}\nTime available: ${o.hoursPerWeek} hours a week`,
    task: 'reasoning', temperature: 0.4, maxTokens: 9000, signal: o.signal, shape,
  });
  if (!data.nodes.length) return null;

  await Promise.all(data.nodes.flatMap((step) => (step.resources ?? []).map(async (resource) => {
    const video = resource.type === 'video' || /youtu\.?be/.test(resource.url);
    Object.assign(resource, await checkLink(resource.url, resource.title, video));
  })));
  return { ...data, level: o.level, hoursPerWeek: o.hoursPerWeek, estimatedTime: duration(totalWeeks(data.nodes, o.hoursPerWeek)) };
}
