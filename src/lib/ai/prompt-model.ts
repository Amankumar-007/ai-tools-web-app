/** Options of the Prompt Optimizer, shared by the page and the API. The page sends only these ids, never instructions. */

export const PROMPT_TARGETS = {
  any: { label: 'Any AI chat', guide: 'Plain, portable prompting that works in every chat model: role, context, task, constraints, output format.' },
  chatgpt: { label: 'ChatGPT', guide: 'Use Markdown headings (# Role, # Context, # Task, # Rules, # Output). Put the most important rule first and repeat the output format at the end.' },
  claude: { label: 'Claude', guide: 'Wrap inputs and sections in XML-style tags (<context>, <task>, <rules>, <output_format>), explain why each rule matters, and put long inputs before the question.' },
  gemini: { label: 'Gemini', guide: 'Be direct and concise, state the goal first, add one or two short examples of good output, and give explicit length and format limits.' },
  code: { label: 'Coding assistant', guide: 'State language, versions, existing files and constraints, expected inputs and outputs, edge cases, tests to pass, and what must not be changed. Ask for a short plan before the code.' },
  image: { label: 'Image generator', guide: 'Write ONE flowing description, not instructions to a chat: subject, setting, composition and camera, lighting, colours, style or medium, mood, aspect ratio. No role, rules or headings. Never name living artists or copyrighted characters.' },
  video: { label: 'Video generator', guide: 'Describe one continuous shot: subject and action over time, camera movement, setting, light, style, sound if it matters, length and aspect ratio. No role or headings.' },
} as const;
export type PromptTarget = keyof typeof PROMPT_TARGETS;

export const PROMPT_DETAIL = {
  short: { label: 'Short', guide: 'Keep the prompt under 90 words.' },
  balanced: { label: 'Balanced', guide: 'Aim for 120 to 250 words.' },
  thorough: { label: 'Thorough', guide: 'Aim for 300 to 500 words, with steps, edge cases and a worked example where it helps.' },
} as const;
export type PromptDetail = keyof typeof PROMPT_DETAIL;

export const PROMPT_REFINEMENTS = {
  shorter: { label: 'Make it shorter', guide: 'Cut it to about half the length without losing any requirement that changes the result.' },
  stricter: { label: 'Stricter output', guide: 'Make the output format exact: structure, length, order, what to leave out, and what to do when information is missing.' },
  examples: { label: 'Add an example', guide: 'Add one short, realistic example of an input and the ideal output.' },
  questions: { label: 'Ask me first', guide: 'Make the AI ask up to 5 short clarifying questions and wait for the answers before doing the task.' },
  simpler: { label: 'Simpler words', guide: 'Use plain everyday words a beginner can edit, keeping the same requirements.' },
} as const;
export type PromptRefinement = keyof typeof PROMPT_REFINEMENTS;

export const MAX_IDEA_CHARS = 6000;

export interface PromptBlank { name: string; hint: string }
export interface OptimizedPrompt { title: string; prompt: string; blanks: PromptBlank[]; why: string[]; tips: string[]; problems: string[] }

const BLANK = /\{\{\s*([^{}\n]{1,50}?)\s*\}\}/g;

/** The blanks really present in a prompt, in order. */
export function blanksIn(prompt: string): string[] {
  return [...new Set([...prompt.matchAll(BLANK)].map((m) => m[1]))];
}

/** The prompt with the filled blanks put in. Empty ones stay visible as [name], so nothing half-done is pasted unnoticed. */
export function fillBlanks(prompt: string, values: Record<string, string>): string {
  return prompt.replace(BLANK, (_, name: string) => values[name]?.trim() || `[${name}]`);
}
