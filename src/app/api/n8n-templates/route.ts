import { NextResponse } from 'next/server';
import { listTemplates } from '@/lib/n8n-library';

export const runtime = 'nodejs';

const HEADERS = { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' };

export async function GET() {
  try {
    return NextResponse.json({ templates: await listTemplates() }, { headers: HEADERS });
  } catch (error) {
    console.error('Error reading templates directory:', error);
    return NextResponse.json({ error: 'Failed to load templates' }, { status: 500 });
  }
}
