import { ImageResponse } from 'next/og'
import type { NextRequest } from 'next/server'

/**
 * 1200×630 Open Graph / Twitter card in the brand style: /{locale}/og?title=…
 * Used by src/lib/metadata.ts for any page without its own share image.
 *
 * The image renderer (Satori) can't shape Arabic, so Arabic pages get the brand card without
 * the title; the title still shows as text in the link preview.
 */
export const revalidate = false

export async function GET(req: NextRequest, ctx: { params: Promise<{ locale: string }> }) {
  const { locale } = await ctx.params
  const raw = locale === 'ar' ? '' : (req.nextUrl.searchParams.get('title') ?? '')
  const title = raw.replace(/\s+/g, ' ').trim().slice(0, 120)
  const tagline = 'Full stack IT for SMEs in Egypt & the Gulf'

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          backgroundColor: '#07140b',
          backgroundImage:
            'radial-gradient(circle at 12% 0%, rgba(34,162,74,0.55), transparent 45%), radial-gradient(circle at 100% 100%, rgba(0,224,112,0.28), transparent 45%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              background: '#22A24A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 56,
              fontWeight: 700,
              color: '#07140b',
            }}
          >
            +
          </div>
          <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>Charge+</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div
            style={{
              fontSize: title.length > 60 ? 60 : 76,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: -2,
              maxWidth: 1000,
            }}
          >
            {title || tagline}
          </div>
          {title ? (
            <div style={{ fontSize: 30, color: 'rgba(255,255,255,0.7)' }}>{tagline}</div>
          ) : null}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 26,
            color: 'rgba(255,255,255,0.65)',
          }}
        >
          <span>chargepluscs.com</span>
          <span style={{ color: '#00E070' }}>Managed IT · Networks · Security · Support</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
