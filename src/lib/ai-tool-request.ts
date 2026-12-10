import { authFetch } from '@/lib/auth-fetch';

/** An error from an AI tool whose message is safe to show. `action` says what would help, when something would. */
export class AiToolError extends Error {
  constructor(message: string, readonly action?: 'login' | 'upgrade') { super(message); this.name = 'AiToolError'; }
}

/** Posts to one of the site's AI tools and returns its answer, with clear messages for the usual problems. */
export async function postAiTool<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await authFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new AiToolError('Could not reach the server. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data as T;
  if (response.status === 401) throw new AiToolError('Please sign in to use this tool. It is free.', 'login');
  if (data?.code === 'quota') throw new AiToolError(data.error, 'upgrade');
  throw new AiToolError(data?.error || (response.status === 504 ? 'That took too long. Please try again.' : 'Something went wrong. Please try again.'));
}
