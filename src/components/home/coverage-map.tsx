import { MapPin } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getSettings, type Office } from '@/lib/settings'
import type { CoverageBlock } from '@/payload-types'

/*
 * Dotted map of Egypt + the Arabian Peninsula. Land is a set of hand-simplified outlines
 * (lon/lat → equirectangular), filled with a dot pattern. Accurate enough for a stylised map.
 */
const LON0 = 24
const LAT0 = 33.5
const K = 20 // px per degree
const W = (60 - LON0) * K
const H = (LAT0 - 12) * K
const xy = (lon: number, lat: number) => [(lon - LON0) * K, (LAT0 - lat) * K] as const
const poly = (pts: number[][]) =>
  pts
    .map(([lon, lat]) =>
      xy(lon!, lat!)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')

const AFRICA = poly([
  [24, 32],
  [25.2, 31.6],
  [29, 30.9],
  [30.4, 31.5],
  [32.3, 31.3],
  [34.2, 31.3],
  [34.9, 29.5],
  [34.25, 27.75],
  [33.6, 28.6],
  [32.55, 29.95],
  [32.7, 29.0],
  [33.8, 27.2],
  [35.6, 23.9],
  [37.3, 21],
  [37.4, 18.7],
  [38.6, 18],
  [39.7, 15.5],
  [41.7, 13.5],
  [43.2, 12.4],
  [43.2, 11.5],
  [24, 11.5],
])
const ARABIA = poly([
  [34.2, 31.3],
  [35.1, 33.6],
  [47.5, 33.6],
  [48.5, 30],
  [48, 29.4],
  [48.4, 28.4],
  [49.6, 27],
  [50.2, 26.2],
  [50.8, 25.6],
  [51.2, 26.1],
  [51.6, 25.3],
  [51.4, 24.4],
  [52.5, 24.2],
  [54.5, 24.3],
  [55.5, 25.4],
  [56.1, 26.2],
  [56.4, 24.9],
  [57.3, 23.9],
  [58.6, 23.6],
  [59.8, 22.4],
  [58.5, 20.4],
  [57.7, 19],
  [56, 17.9],
  [55, 17],
  [52.2, 15.6],
  [49, 14.5],
  [45, 12.8],
  [43.4, 12.7],
  [42.8, 15],
  [42.6, 16.8],
  [41.2, 19],
  [39.2, 21.5],
  [38.1, 24.1],
  [36.6, 26],
  [35.2, 28],
  [34.9, 29.5],
])
const IRAN = poly([
  [47.5, 33.6],
  [48.5, 30],
  [50.2, 29.2],
  [51, 27.9],
  [54, 26.6],
  [56.3, 27.2],
  [57.3, 25.8],
  [60.2, 25.3],
  [60.2, 33.6],
])

export async function CoverageMap({
  locale,
  block,
  offices: given,
  showList = true,
}: {
  locale: string
  block?: Partial<CoverageBlock>
  offices?: Office[]
  showList?: boolean
}) {
  const t = await getTranslations({ locale, namespace: 'Coverage' })
  const offices = given ?? (await getSettings(locale)).offices
  if (!offices.length) return null
  const h = headerCopy(block, t)
  const pts = offices.map((o) => xy(o.lon, o.lat))
  const hqIndex = Math.max(
    0,
    offices.findIndex((o) => o.hq),
  )
  const route = (a: readonly [number, number], b: readonly [number, number]) => {
    const mx = (a[0] + b[0]) / 2
    const my = Math.min(a[1], b[1]) - 60
    return `M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`
  }
  // Arcs from the headquarters to every office, plus a faint arc between neighbours.
  const arcs = pts.flatMap((p, i) => {
    const out: { d: string; faint?: boolean }[] = []
    if (i !== hqIndex) out.push({ d: route(pts[hqIndex]!, p) })
    if (i > 0 && i - 1 !== hqIndex && i !== hqIndex) out.push({ d: route(pts[i - 1]!, p), faint: true })
    return out
  })
  const mapLabel = t('mapLabel', { cities: offices.map((o) => o.city).join(', ') })

  return (
    <Section id="coverage" tone="dark" className="overflow-hidden">
      <div className="grid items-center gap-12 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <SectionHeader
            tone="dark"
            eyebrow={h.eyebrow}
            lead={h.lead}
            accent={h.accent}
            lede={h.lede}
            className="mb-10 sm:mb-10"
          />
          {showList ? (
            <ul className="space-y-3">
              {offices.map((o) => (
                <li
                  key={o.city}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4"
                >
                  <span className="grid size-10 place-items-center rounded-full bg-green-400/10 text-green-400">
                    <MapPin aria-hidden className="size-5" />
                  </span>
                  <span>
                    <span className="block font-semibold text-white">{o.city}</span>
                    <span className="block text-sm text-white/65">{o.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <figure dir="ltr" className="relative lg:col-span-3">
          {/* The map is geographic, so it is never mirrored in RTL. */}
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={mapLabel} className="h-auto w-full">
            <defs>
              <pattern id="map-dots" width="9" height="9" patternUnits="userSpaceOnUse">
                <circle cx="4.5" cy="4.5" r="1.9" fill="rgb(255 255 255 / 0.22)" />
              </pattern>
              <radialGradient id="pin-glow">
                <stop offset="0" stopColor="var(--color-green-400)" stopOpacity="0.55" />
                <stop offset="1" stopColor="var(--color-green-400)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g fill="url(#map-dots)">
              <polygon points={AFRICA} />
              <polygon points={ARABIA} />
              <polygon points={IRAN} />
            </g>
            <g
              fill="none"
              stroke="var(--color-green-400)"
              strokeWidth="1.6"
              strokeDasharray="5 6"
              strokeOpacity="0.7"
            >
              {arcs.map((a, i) => (
                <path key={i} d={a.d} strokeOpacity={a.faint ? 0.35 : undefined} />
              ))}
            </g>
            {offices.map((o, i) => {
              const [x, y] = pts[i]!
              return (
                <g key={o.city}>
                  <circle cx={x} cy={y} r={o.hq ? 42 : 30} fill="url(#pin-glow)" />
                  <circle cx={x} cy={y} r={o.hq ? 8 : 6} fill="var(--color-green-400)" />
                  <circle
                    cx={x}
                    cy={y}
                    r={o.hq ? 14 : 11}
                    fill="none"
                    stroke="var(--color-green-400)"
                    strokeOpacity="0.5"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={y + (o.hq ? -26 : 36)}
                    textAnchor="middle"
                    className="fill-white text-[22px] font-semibold"
                    style={{ fontFamily: locale === 'ar' ? 'var(--font-arabic)' : undefined }}
                  >
                    {o.city}
                  </text>
                </g>
              )
            })}
          </svg>
        </figure>
      </div>
    </Section>
  )
}
