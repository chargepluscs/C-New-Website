import { MapPin } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getSettings, type Office } from '@/lib/settings'
import type { CoverageBlock } from '@/payload-types'

/*
 * Dotted map of northern Egypt (the Delta, Greater Cairo, Suez and the industrial cities): the
 * area Charge+ covers on site (§12.2 Stage 9, Egypt only). A hand-simplified outline
 * (lon/lat → equirectangular) filled with a dot pattern. Accurate enough for a stylised map.
 */
const LON0 = 28.5
const LON1 = 34.5
const LAT0 = 31.8
const LAT1 = 28.5
const K = 90 // px per degree
const W = (LON1 - LON0) * K
const H = (LAT0 - LAT1) * K
const xy = (lon: number, lat: number) => [(lon - LON0) * K, (LAT0 - lat) * K] as const
const poly = (pts: number[][]) =>
  pts
    .map(([lon, lat]) =>
      xy(lon!, lat!)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')

const EGYPT = poly([
  [28.5, 30.85],
  [29, 30.9],
  [29.9, 31.25],
  [30.4, 31.5],
  [31, 31.6],
  [31.9, 31.5],
  [32.3, 31.3],
  [33, 31.1],
  [34.2, 31.3],
  [34.5, 30.4],
  [34.5, 28.5],
  [33.3, 28.5],
  [32.6, 29.95],
  [32.5, 29.9],
  [32.65, 29.1],
  [33, 28.5],
  [28.5, 28.5],
])

/** Cities served on site besides the offices (names in messages → Coverage.areas). */
const AREAS = [
  { id: 'alexandria', lon: 29.92, lat: 31.2 },
  { id: '6th-of-october', lon: 30.93, lat: 29.97 },
  { id: '10th-of-ramadan', lon: 31.74, lat: 30.3 },
  { id: 'sokhna-suez', lon: 32.4, lat: 29.65 },
] as const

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
    const my = Math.min(a[1], b[1]) - 40
    return `M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`
  }
  // Arcs from the headquarters to every office, plus a faint arc between neighbours.
  const arcs = pts.flatMap((p, i) => {
    const out: { d: string; faint?: boolean }[] = []
    if (i !== hqIndex) out.push({ d: route(pts[hqIndex]!, p) })
    if (i > 0 && i - 1 !== hqIndex && i !== hqIndex) out.push({ d: route(pts[i - 1]!, p), faint: true })
    return out
  })
  const areas = AREAS.map((a) => ({ ...a, name: t(`areas.${a.id}`), at: xy(a.lon, a.lat) }))
  const mapLabel = t('mapLabel', {
    cities: [...offices.map((o) => o.city), ...areas.map((a) => a.name)].join(', '),
  })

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
              <li className="flex flex-wrap gap-2 pt-2">
                {areas.map((a) => (
                  <span
                    key={a.id}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-white/80"
                  >
                    {a.name}
                  </span>
                ))}
              </li>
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
              <polygon points={EGYPT} />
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
              {/* From the headquarters out to each city we cover. */}
              {pts[hqIndex]
                ? areas.map((a) => <path key={a.id} d={route(pts[hqIndex]!, a.at)} strokeOpacity={0.4} />)
                : null}
            </g>
            {areas.map((a) => (
              <g key={a.id}>
                <circle cx={a.at[0]} cy={a.at[1]} r={12} fill="url(#pin-glow)" />
                <circle cx={a.at[0]} cy={a.at[1]} r={4.5} fill="var(--color-green-400)" fillOpacity="0.85" />
              </g>
            ))}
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
