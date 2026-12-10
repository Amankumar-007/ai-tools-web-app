import 'server-only';

import { readJsonLimited } from '@/lib/security/body';
import { MAX_JOB_CHARS, MAX_RESUME_CHARS, MIN_RESUME_CHARS } from './resume-checks';

/** The resume and (optional) job description sent to the resume tools, checked. */
export async function readResumeRequest(req: Request): Promise<{ resume: string; job: string } | { error: string; status: number }> {
  const read = await readJsonLimited<{ resume?: unknown; jobDescription?: unknown }>(req, 300 * 1024);
  if (!read.ok) return { error: read.error, status: read.status };
  const resume = typeof read.data?.resume === 'string' ? read.data.resume.trim() : '';
  const job = typeof read.data?.jobDescription === 'string' ? read.data.jobDescription.trim() : '';
  if (resume.length < MIN_RESUME_CHARS) return { error: 'There is too little text to review. Upload the full resume, or paste its text.', status: 400 };
  if (resume.length > MAX_RESUME_CHARS) return { error: 'That is much longer than a resume. Upload only the resume itself.', status: 413 };
  if (job.length > MAX_JOB_CHARS) return { error: 'The job description is too long. Paste only the role and its requirements.', status: 413 };
  return { resume, job: job.length >= 40 ? job : '' };
}
