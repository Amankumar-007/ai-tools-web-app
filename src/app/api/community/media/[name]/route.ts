import fs from 'node:fs/promises';
import path from 'node:path';
import { DEV_MEDIA_DIR } from '@/lib/community/memory-store';

export const runtime = 'nodejs';

const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

/** Local development only: serves post images saved in .data/community-media. Production uses Supabase Storage. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const { name } = await params;
  const ext = name.split('.').pop() || '';
  if (!/^[A-Za-z0-9_-]+\.(png|jpg|gif|webp)$/.test(name) || !TYPES[ext]) return new Response('Not found', { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(DEV_MEDIA_DIR, name));
    return new Response(new Uint8Array(bytes), {
      headers: { 'Content-Type': TYPES[ext], 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
