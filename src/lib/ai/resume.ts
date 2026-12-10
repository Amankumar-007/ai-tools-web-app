import 'server-only';

import { matchKeywords } from '@/lib/daily-tools/resume/keywords';
import type { AnalysisResult } from '@/types/types';
import { askAssistant, askAssistantJson, material, MATERIAL_RULE } from './assistant';
import { objList, percent, str, strList } from './json';
import { checkResume, checksScore, dropNeedlessBlanks, mentions, newNumbers } from './resume-checks';

const ANALYZE = `You are TomatoAI, a senior recruiter who reviews resumes for people applying in India and abroad. Be direct, specific and fair.
Answer with ONLY this JSON object:
{"contentScore":0,"grammarScore":0,"fitScore":0,"summary":"2-3 sentences","strengths":["..."],"weaknesses":[{"issue":"...","location":"section or job it is in","suggestion":"exactly what to change, with a rewritten example","impact":"High"}],"jobSkills":["..."],"domainSkills":["..."],"improvementTips":["..."],"suggestedRoles":["..."],"layoutSuggestions":["..."],"grammarIssues":[{"issue":"...","location":"...","originalText":"copied exactly","correctedText":"...","explanation":"..."}],"checklist":["..."]}

Rules:
- Scores are 0 to 100 and honest: 50 is an average resume, 75 is good, 90 is exceptional. contentScore is the strength of the achievements and clarity; grammarScore is language quality; fitScore is how well the person's experience fits the job (or, without a job description, how coherent their career story is).
- 4 to 6 strengths, each pointing at something really in the resume.
- 4 to 7 weaknesses, most harmful first; impact is High, Medium or Low. Each suggestion must be usable as written. Never invent facts or numbers in an example: put [number] or [result] where the person must fill one in.
- jobSkills: when there is a job description, the 10 to 18 concrete skills, tools, qualifications and domain terms it asks for, each 1 to 3 words, copied as the job post writes them; otherwise [].
- domainSkills: up to 8 skills that people with this background usually list and that this resume does not mention.
- grammarIssues: only real mistakes, at most 8, with originalText copied word for word from the resume. [] if there are none. Odd spacing or broken lines come from reading the file and are not mistakes.
- 4 to 6 improvementTips, 4 to 6 suggestedRoles, 3 to 4 layoutSuggestions, 6 to 8 checklist items (short, in the order to do them).
${MATERIAL_RULE}`;

type Review = Omit<AnalysisResult, 'score' | 'atsCompatibility' | 'missingKeywords' | 'checks'> & { contentScore: number; fitScore: number; jobSkills: string[]; domainSkills: string[] };

function shapeReview(raw: Record<string, unknown>): Review | null {
  const summary = str(raw.summary, 900);
  const strengths = strList(raw.strengths, 8);
  const weaknesses = objList(raw.weaknesses, 8).map((w) => ({
    issue: str(w.issue, 300), location: str(w.location, 120) || 'Whole resume', suggestion: str(w.suggestion, 900),
    impact: (['High', 'Medium', 'Low'] as const).find((i) => i.toLowerCase() === str(w.impact).toLowerCase()) ?? 'Medium',
  })).filter((w) => w.issue && w.suggestion);
  if (!summary || !strengths.length || !weaknesses.length) return null;
  return {
    summary, strengths, weaknesses,
    contentScore: percent(raw.contentScore, 60), grammarAndStyleScore: percent(raw.grammarScore, 75), fitScore: percent(raw.fitScore, 60), experienceRelevanceScore: percent(raw.fitScore, 60),
    jobSkills: strList(raw.jobSkills, 20, 60), domainSkills: strList(raw.domainSkills, 10, 60),
    improvementTips: strList(raw.improvementTips, 8), suggestedRoles: strList(raw.suggestedRoles, 8, 80), layoutSuggestions: strList(raw.layoutSuggestions, 5), ats100Checklist: strList(raw.checklist, 10),
    grammarIssues: objList(raw.grammarIssues, 8).map((g) => ({ issue: str(g.issue, 200), location: str(g.location, 120), originalText: str(g.originalText, 400), correctedText: str(g.correctedText, 400), explanation: str(g.explanation, 400) })),
  };
}

const squash = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

export async function analyzeResume(resume: string, job: string, signal?: AbortSignal): Promise<AnalysisResult> {
  const { data: review } = await askAssistantJson({
    system: ANALYZE,
    user: `Resume:\n${material(resume)}\n\n${job ? `Job description to compare with:\n${material(job)}` : 'No job description was given.'}`,
    task: 'document', temperature: 0.2, maxTokens: 6000, signal, shape: shapeReview,
  });

  // The AI gives the judgement; everything that can be measured is measured here instead of believed.
  const checks = checkResume(resume);
  const ats = checksScore(checks);
  const unique = (list: string[]) => [...new Map(list.map((item) => [item.toLowerCase(), item])).values()];

  let matched: string[] = [];
  let missing = unique(review.domainSkills).filter((skill) => !mentions(resume, skill));
  let match: number | undefined;
  if (job) {
    // Only skills the job post really names count, and "missing" means the word is really not in the resume.
    const wanted = unique(review.jobSkills).filter((skill) => mentions(job, skill));
    if (wanted.length >= 4) {
      matched = wanted.filter((skill) => mentions(resume, skill));
      missing = wanted.filter((skill) => !matched.includes(skill));
      match = Math.round((matched.length / wanted.length) * 100);
    } else {
      const plain = matchKeywords(resume, job, 20);
      matched = plain.found.map((k) => k.term); missing = plain.missing.map((k) => k.term); match = plain.percent;
    }
  }

  const { contentScore, fitScore, jobSkills: _jobSkills, domainSkills: _domainSkills, ...rest } = review;
  const fit = match === undefined ? fitScore : Math.round(match * 0.6 + fitScore * 0.4);
  const score = match === undefined
    ? contentScore * 0.45 + ats * 0.35 + rest.grammarAndStyleScore * 0.2
    : contentScore * 0.3 + ats * 0.25 + rest.grammarAndStyleScore * 0.1 + fit * 0.35;

  const text = squash(resume);
  return {
    ...rest,
    score: Math.round(score), atsCompatibility: ats, experienceRelevanceScore: fit,
    missingKeywords: missing, matchedKeywords: matched, keywordMatch: match,
    checks: checks.map(({ id, label, ok, detail }) => ({ id, label, ok, detail })),
    // A "mistake" that is not in the resume, or a correction that changes nothing, was made up.
    grammarIssues: (rest.grammarIssues ?? []).filter((g) => g.originalText && g.correctedText && g.originalText !== g.correctedText && text.includes(squash(g.originalText))),
  };
}

const CHANGES_MARK = '=====CHANGES=====';
const OPTIMIZE = `You are TomatoAI, a professional resume writer. Rewrite the resume so it is clearer, stronger and easy for job portals to read, and, when there is a job description, aimed at that job.

Honesty rules, which come before everything else:
- Use only facts from the resume. Never add an employer, title, date, degree, certificate, skill, tool, number or result that is not there.
- Keep every figure of the resume exactly where it applies. Write [add number] only in a point that has no figure at all and would be stronger with one, at most three times; never next to a figure the resume already gives.
- Keep every number the resume has. Do not add results or benefits it does not state ("on schedule", "improving user satisfaction").
- If the job asks for something the resume does not show, leave it out of the resume and list it as a gap.

Writing rules:
- Markdown: "# Name", one line of contact details, then "## " sections in this order when they have content: Summary, Skills, Experience, Projects, Education, Certifications. "### Job title, Company" with the dates on the next line, then "- " bullets.
- Bullets: start with a strong verb, then what was done and the result. 12 to 28 words. No "Responsible for".
- Use the job description's own wording for skills the person really has. Keep every job, degree and date. No tables, icons or columns.

After the resume write a line with exactly ${CHANGES_MARK} and then:
- 3 to 6 bullets starting with "- " on what you changed and why
- for each real gap, a bullet starting with "- Gap: "
${MATERIAL_RULE}`;

export interface OptimizedResume { resume: string; changes: string[]; gaps: string[]; confirmNumbers: string[]; keywordsBefore?: number; keywordsAfter?: number }

export async function optimizeResume(resume: string, job: string, signal?: AbortSignal): Promise<OptimizedResume> {
  const { text } = await askAssistant({
    system: OPTIMIZE,
    user: `Resume:\n${material(resume)}\n\n${job ? `Job description:\n${material(job)}` : 'No job description: improve it for the kind of role the person already does.'}`,
    task: 'writing', temperature: 0.3, maxTokens: 7000, signal,
    accept: (answer) => answer.split(CHANGES_MARK)[0].length > Math.min(400, resume.length * 0.4),
  });
  const [body, notes = ''] = text.replace(/^```(?:markdown|md)?\s*\n|\n```\s*$/g, '').split(CHANGES_MARK);
  const bullets = notes.split('\n').map((line) => line.replace(/^(\s*[-*•]\s+)+/, '').trim()).filter((line) => line.length > 3);
  const rewritten = dropNeedlessBlanks(body.replace(/\n-{3,}\s*$/, '').trim());
  return {
    resume: rewritten,
    changes: bullets.filter((b) => !/^\**gaps?\b/i.test(b)).slice(0, 8),
    gaps: bullets.filter((b) => /^\**gap\**\s*:/i.test(b)).map((b) => b.replace(/^\**gap\**\s*:\s*\**\s*/i, '')).slice(0, 8),
    confirmNumbers: newNumbers(resume, rewritten),
    ...(job ? { keywordsBefore: matchKeywords(resume, job).percent, keywordsAfter: matchKeywords(rewritten, job).percent } : {}),
  };
}
