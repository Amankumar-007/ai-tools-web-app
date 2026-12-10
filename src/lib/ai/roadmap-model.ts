/** The roadmap's data and scheduling. Pure helpers shared by the API and the page. */

export type RoadmapResource = { title: string; type?: string; url: string; verified?: boolean };
export type RoadmapStep = {
  id: string; label: string; type?: string; level?: string; description?: string; hours?: number;
  skills?: string[]; projects?: string[]; resources?: RoadmapResource[]; outcome?: string; check?: string;
};
export type Roadmap = {
  title: string; description?: string; level?: string; estimatedTime?: string; hoursPerWeek?: number;
  nodes: RoadmapStep[]; edges: { id?: string; source: string; target: string }[];
};

export const ROADMAP_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const ROADMAP_HOURS = [2, 5, 10, 20] as const;
export const ROADMAP_AIMS = ['Get a job', 'Build something real', 'Pass an exam or interview', 'Learn for myself'] as const;
export const MAX_GOAL_CHARS = 500;

const DEFAULT_STEP_HOURS = 8;
export const stepHours = (step: RoadmapStep) => step.hours || DEFAULT_STEP_HOURS;

/** Which weeks each step falls in, at the learner's pace. */
export function schedule(steps: RoadmapStep[], hoursPerWeek: number): { from: number; to: number }[] {
  let spent = 0;
  return steps.map((step) => {
    const from = Math.floor(spent / hoursPerWeek) + 1;
    spent += stepHours(step);
    return { from, to: Math.max(from, Math.ceil(spent / hoursPerWeek)) };
  });
}

export function duration(weeks: number): string {
  if (weeks < 9) return `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
  const months = Math.round(weeks / 4.345);
  return `about ${months} months`;
}

export const totalWeeks = (steps: RoadmapStep[], hoursPerWeek: number) => Math.max(1, Math.ceil(steps.reduce((sum, step) => sum + stepHours(step), 0) / hoursPerWeek));

/**
 * The order of the steps is the plan, so arrows may only point forward. Arrows to unknown steps or backwards are
 * dropped, and a step left with nothing leading to it is joined to the one before.
 */
export function tidyEdges(ids: string[], edges: { source: string; target: string }[]): { id: string; source: string; target: string }[] {
  const order = new Map(ids.map((id, index) => [id, index]));
  const seen = new Set<string>();
  const kept: { id: string; source: string; target: string }[] = [];
  const add = (source: string, target: string) => {
    const id = `e${source}-${target}`;
    if (!seen.has(id)) { seen.add(id); kept.push({ id, source, target }); }
  };
  for (const { source, target } of edges) {
    const from = order.get(source); const to = order.get(target);
    if (from !== undefined && to !== undefined && from < to) add(source, target);
  }
  ids.forEach((id, index) => { if (index > 0 && !kept.some((edge) => edge.target === id)) add(ids[index - 1], id); });
  return kept;
}
