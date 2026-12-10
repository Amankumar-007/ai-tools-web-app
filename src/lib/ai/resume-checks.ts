import { lines } from '@/lib/daily-tools/resume/model';
import { stem } from '@/lib/daily-tools/resume/keywords';

/**
 * Checks on a resume's text that need no AI: things a job portal's parser or a recruiter's first look depends on.
 * They are measured, so the same resume always gets the same result.
 */

export const MAX_RESUME_CHARS = 40_000;
export const MIN_RESUME_CHARS = 200;
export const MAX_JOB_CHARS = 15_000;

export interface ResumeCheck { id: string; label: string; ok: boolean; detail: string; weight: number }

const SECTIONS: Array<{ id: string; label: string; pattern: RegExp; weight: number }> = [
  { id: 'experience', label: 'Experience section', weight: 15, pattern: /^\W*(work |professional |relevant )?(experience|employment( history)?|work history|internships?|career history)\b/im },
  { id: 'education', label: 'Education section', weight: 10, pattern: /^\W*(education|academic (background|qualifications?)|qualifications?|academics)\b/im },
  { id: 'skills', label: 'Skills section', weight: 12, pattern: /^\W*((technical |key |core |professional )?(skills|competenc(y|ies))|technologies|tech stack|tools)\b/im },
];
const VERBS = new Set('achieved built created cut delivered designed developed drove earned expanded generated grew handled implemented improved increased introduced launched led managed optimized optimised organized organised oversaw planned produced ran reduced resolved saved scaled secured shipped simplified sold spearheaded streamlined supervised trained won wrote automated analyzed analysed architected coordinated conducted converted directed established executed facilitated founded initiated maintained mentored migrated negotiated owned presented processed recruited redesigned researched supported taught tested tracked transformed collaborated deployed engineered integrated authored administered boosted closed consulted accelerated assembled audited budgeted'.split(' '));
const WEAK_OPENERS = /^(responsible for|worked on|helped|duties included|involved in|tasked with|assisted)\b/i;
const CLICHES = ['hard working', 'hardworking', 'team player', 'go-getter', 'self-starter', 'think outside the box', 'results-driven', 'detail-oriented', 'synergy', 'quick learner', 'passionate', 'dynamic individual'];

/** The lines that describe work: those with a bullet mark, or long enough to be a sentence and starting like one. */
export function bulletLines(text: string): string[] {
  const marked = text.split(/\r?\n/).filter((line) => /^\s*([•◦▪●·‣⁃*–—-]|\d{1,2}[.)])\s+\S/.test(line));
  const source = marked.length >= 3 ? marked.join('\n') : text;
  return lines(source).filter((line) => line.split(/\s+/).length >= 5 && /^[A-Za-z]/.test(line) && (marked.length >= 3 || VERBS.has(line.split(/\s+/)[0].toLowerCase()) || WEAK_OPENERS.test(line)));
}

export function checkResume(text: string): ResumeCheck[] {
  const words = text.trim().split(/\s+/).length;
  const bullets = bulletLines(text);
  const withNumber = bullets.filter((b) => /\d/.test(b)).length;
  const strong = bullets.filter((b) => VERBS.has(b.split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, ''))).length;
  const weak = bullets.filter((b) => WEAK_OPENERS.test(b)).length;
  const cliches = CLICHES.filter((c) => text.toLowerCase().includes(c));
  const digits = (text.match(/(?:\+?\d[\d\s().-]{8,16}\d)/g) ?? []).some((p) => { const n = p.replace(/\D/g, '').length; return n >= 10 && n <= 13; });
  const share = (n: number) => (bullets.length ? Math.round((n / bullets.length) * 100) : 0);
  const years = text.match(/\b(19|20)\d{2}\b/g) ?? [];

  return [
    { id: 'email', label: 'Email address', weight: 10, ok: /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text), detail: 'Recruiters and portals need it in plain text, not inside an image or icon.' },
    { id: 'phone', label: 'Phone number', weight: 6, ok: digits, detail: 'Write it with the country code, for example +91 98765 43210.' },
    { id: 'link', label: 'LinkedIn, GitHub or portfolio link', weight: 4, ok: /linkedin\.com|github\.com|behance\.net|dribbble\.com|https?:\/\/|\bportfolio\b/i.test(text), detail: 'A profile link lets a recruiter see more of your work.' },
    ...SECTIONS.map((s) => ({ id: s.id, label: s.label, weight: s.weight, ok: s.pattern.test(text), detail: 'Use this plain heading on its own line, so parsers file the content correctly.' })),
    { id: 'dates', label: 'Dates with years', weight: 8, ok: years.length >= 2, detail: 'Give each job and course a start and end, for example "Jun 2021 - Mar 2024".' },
    {
      id: 'length', label: 'Length', weight: 8, ok: words >= 250 && words <= 1100,
      detail: words < 250 ? `Only ${words} words. Add results and projects; most good one-page resumes have 350 to 700.` : words > 1100 ? `${words} words is long. Cut older or weaker points; aim for one or two pages.` : `${words} words, a good length.`,
    },
    {
      id: 'numbers', label: 'Results with numbers', weight: 15, ok: bullets.length >= 3 && withNumber / bullets.length >= 0.35,
      detail: bullets.length < 3 ? 'Few bullet points were found. List what you did as separate points.' : `${withNumber} of ${bullets.length} points have a number (${share(withNumber)}%). Aim for at least a third: %, money, people or time.`,
    },
    {
      id: 'verbs', label: 'Points start with action verbs', weight: 8, ok: bullets.length >= 3 && strong / bullets.length >= 0.5 && weak === 0,
      detail: bullets.length < 3 ? 'Start each point with a verb such as Built, Led or Reduced.' : weak ? `${weak} ${weak === 1 ? 'point starts' : 'points start'} with a weak phrase such as "Responsible for". Say what you did instead.` : `${strong} of ${bullets.length} points start with a strong verb.`,
    },
    { id: 'cliches', label: 'No empty phrases', weight: 4, ok: cliches.length < 2, detail: cliches.length ? `Found: ${cliches.slice(0, 4).join(', ')}. Replace them with a fact that proves it.` : 'None found.' },
  ];
}

export function checksScore(checks: ResumeCheck[]): number {
  const total = checks.reduce((sum, check) => sum + check.weight, 0);
  return Math.round((checks.filter((check) => check.ok).reduce((sum, check) => sum + check.weight, 0) / total) * 100);
}

const words = (text: string) => (text.toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g) ?? []).map((w) => stem(w.replace(/\.+$/, '')));

/** Does the resume mention this skill? Forgives endings ("testing" / "tests") and punctuation ("Node.js" / "NodeJS"). */
export function mentions(text: string, term: string): boolean {
  const wanted = words(term).join(' ');
  if (!wanted) return false;
  if (` ${words(text).join(' ')} `.includes(` ${wanted} `)) return true;
  const tight = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, '');
  return tight(term).length >= 5 && tight(text).includes(tight(term));
}

const numbersIn = (text: string) => new Set((text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, '').replace(/^0+(?=\d)/, '')));

/** Removes the "[add number]" a model sometimes puts after a point that already has its figure. */
export function dropNeedlessBlanks(text: string): string {
  return text.split('\n').map((line) => (/\d/.test(line) ? line.replace(/[,;]?\s*\[add (?:number|detail)\](?=\s*[.;]?\s*$)/i, '') : line)).join('\n');
}

/** Numbers in the rewritten resume that the original never contained: the person must confirm or remove them. */
export function newNumbers(original: string, rewritten: string): string[] {
  const known = numbersIn(original);
  // List numbering ("1. ") is not a claim.
  return [...numbersIn(rewritten.replace(/^\s*\d{1,2}[.)]\s/gm, ''))].filter((n) => !known.has(n)).slice(0, 12);
}
