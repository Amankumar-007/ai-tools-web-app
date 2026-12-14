import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 20;

const ID = /^[\w-]{11}$/;
const CACHE_MS = 30 * 60_000;
const cache = new Map<string, { at: number; body: { title: string; channel: string; tags: string[] } }>();

function decodeJsonString(s: string): string {
  try { return JSON.parse(`"${s}"`) as string; } catch { return s; }
}

/**
 * YouTube Tag Extractor: reads the public tags of one video from its public watch page. Only a validated 11-character
 * video id reaches this route, so the only address ever requested is https://www.youtube.com/watch?v=<id>.
 * No cookies or sign-in are used. Rate limits are per IP (see policies.ts).
 */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('v') ?? '';
  if (!ID.test(id)) return NextResponse.json({ error: 'That is not a valid YouTube video id.' }, { status: 400 });

  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < CACHE_MS) return NextResponse.json(hit.body);

  let html: string;
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9', Cookie: 'CONSENT=YES+1' },
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return NextResponse.json({ error: 'YouTube did not return this video. Check the link.' }, { status: 502 });
    html = (await res.text()).slice(0, 3_000_000);
  } catch {
    return NextResponse.json({ error: 'Could not reach YouTube. Please try again.' }, { status: 502 });
  }

  const status = html.match(/"playabilityStatus":\{"status":"(\w+)"/)?.[1];
  if (status && status !== 'OK' && status !== 'LIVE_STREAM_OFFLINE') return NextResponse.json({ error: 'This video is private, removed or age-restricted, so its tags are not public.' }, { status: 404 });

  const keywords = html.match(/"keywords":\[((?:"(?:[^"\\]|\\.)*",?)*)\]/)?.[1];
  const tags = keywords ? [...keywords.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => decodeJsonString(m[1])).filter(Boolean).slice(0, 100) : [];
  const title = decodeJsonString(html.match(/"videoDetails":\{"videoId":"[\w-]{11}","title":"((?:[^"\\]|\\.)*)"/)?.[1] ?? '') || (html.match(/<meta name="title" content="([^"]*)"/)?.[1] ?? '');
  const channel = decodeJsonString(html.match(/"ownerChannelName":"((?:[^"\\]|\\.)*)"/)?.[1] ?? html.match(/"author":"((?:[^"\\]|\\.)*)"/)?.[1] ?? '');
  if (!title) return NextResponse.json({ error: 'Could not read this video page. Try again in a minute.' }, { status: 502 });

  const body = { title, channel, tags };
  if (cache.size > 500) cache.clear();
  cache.set(id, { at: Date.now(), body });
  return NextResponse.json(body, { headers: { 'Cache-Control': 'public, max-age=1800' } });
}
