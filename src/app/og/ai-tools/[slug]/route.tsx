import { ImageResponse } from 'next/og'

import { getToolBySlug } from '@/lib/tools'
import { SITE_URL } from '@/metadata-utils'

/**
 * Share card for an AI tool review page (/ai-tools/<slug>): 1200 x 630, flat colours (a gradient makes the PNG
 * several times larger and chat apps then skip it). Made the first time it is asked for and then cached, so the
 * 400+ cards do not slow down the build.
 */

export const revalidate = 604800

export function generateStaticParams() {
  return []
}

const PRICING_COLOUR: Record<string, string> = { Free: '#10b981', Freemium: '#3b82f6', Paid: '#f59e0b' }

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const tool = getToolBySlug((await params).slug)
  if (!tool) return new Response('Not found', { status: 404 })

  const name = tool.name
  const accent = PRICING_COLOUR[tool.pricing] ?? '#3b82f6'
  const initials = name.replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'AI'
  const blurb = tool.description.length > 120 ? `${tool.description.slice(0, 117).replace(/\s+\S*$/, '')}…` : tool.description
  const host = new URL(SITE_URL).host

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, position: 'relative', overflow: 'hidden', background: '#0f172a', color: 'white' }}>
        <div style={{ position: 'absolute', display: 'flex', right: -160, top: -180, width: 620, height: 620, borderRadius: 310, background: accent, opacity: 0.35 }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', padding: '12px 26px', borderRadius: 999, background: 'rgba(255,255,255,0.14)', fontSize: 28, fontWeight: 600 }}>{tool.category}</div>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 600, opacity: 0.9 }}>TomatoAi · AI Tools Directory</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 160, height: 160, borderRadius: 40, background: accent, fontSize: 76, fontWeight: 800, marginRight: 48 }}>{initials}</div>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ display: 'flex', fontSize: name.length > 24 ? 60 : 76, fontWeight: 800, lineHeight: 1.05 }}>{name}</div>
            <div style={{ display: 'flex', marginTop: 20, fontSize: 32, lineHeight: 1.3, opacity: 0.88 }}>{blurb}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 28, opacity: 0.9 }}>
          <div style={{ display: 'flex' }}>{host}/ai-tools</div>
          <div style={{ display: 'flex' }}>{`Pricing: ${tool.pricing} · Features · Alternatives`}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
