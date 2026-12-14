import { cleanSeed } from '@/lib/community/avatar';
import { isVeggie, veggieSvg } from '@/lib/community/veggie';

/**
 * /avatar/<vegetable>/<seed>.svg: a member's vegetable avatar.
 * The picture for a URL never changes, so browsers and the CDN keep it for a year.
 * Only fixed shapes and colours go into the SVG (never the seed text), and the response
 * forbids scripts, so opening it directly cannot run anything.
 */
export function GET(_req: Request, ctx: { params: Promise<{ kind: string; file: string }> }) {
  return ctx.params.then(({ kind, file }) => {
    const m = /^([A-Za-z0-9_-]{1,32})\.svg$/.exec(file);
    if (!isVeggie(kind) || !m) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=3600' } });
    return new Response(veggieSvg(kind, cleanSeed(m[1])), {
      headers: {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
      },
    });
  });
}
