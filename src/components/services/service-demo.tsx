import {
  Atom,
  Cable,
  Camera,
  CheckCircle2,
  Cpu,
  DoorOpen,
  Globe,
  Headset,
  Laptop,
  Mail,
  Printer,
  Server,
  ShieldCheck,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'

import { DynamicIcon } from '@/components/icons/dynamic-icon'
import { cn } from '@/lib/utils'

/**
 * Animated "how it looks" panel for a service page hero: a small mock of what the client gets
 * (a dashboard, a network map, a ticket queue…). Decorative and illustrative: no live data.
 * Pure CSS animation, frozen under reduced motion (globals.css).
 */
export async function ServiceDemo({
  slug,
  icon,
  locale,
}: {
  slug: string
  icon?: string | null
  locale: string
}) {
  const t = await getTranslations({ locale, namespace: 'ServiceDemo' })
  const key = slug in demos ? (slug as DemoKey) : null
  const T = (k: string) => t(`${key ?? 'generic'}.${k}`)

  return (
    <figure
      aria-hidden
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-forest-925/80 shadow-glow backdrop-blur-md"
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-green-400/70" />
        </span>
        <span className="truncate text-sm font-semibold text-white/85">{T('title')}</span>
        <span className="ms-auto inline-flex items-center gap-1.5 rounded-full bg-green-400/10 px-2.5 py-0.5 text-[0.7rem] font-semibold tracking-wide text-green-400 uppercase rtl:tracking-normal">
          <span className="size-1.5 animate-demo-pulse rounded-full bg-green-400" />
          {t('live')}
        </span>
      </div>
      <div className="relative min-h-[17rem] p-5 sm:p-6">
        {key ? demos[key](T) : <Generic icon={icon} />}
      </div>
      <figcaption className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-3 text-xs text-white/50">
        <span>{T('caption')}</span>
        <span className="shrink-0 rounded-full border border-white/10 px-2 py-0.5">{t('illustration')}</span>
      </figcaption>
    </figure>
  )
}

type Tr = (k: string) => string
type DemoKey = keyof typeof demos

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` })

function StatusDot({ tone = 'ok', d = 0 }: { tone?: 'ok' | 'busy' | 'new'; d?: number }) {
  return (
    <span
      style={delay(d)}
      className={cn(
        'size-2 shrink-0 animate-demo-pulse rounded-full',
        tone === 'ok' && 'bg-green-400',
        tone === 'busy' && 'bg-amber-400',
        tone === 'new' && 'bg-sky-400',
      )}
    />
  )
}

function Row({ icon: Icon, label, status, tone, d }: { icon: LucideIcon; label: string; status: string; tone?: 'ok' | 'busy' | 'new'; d?: number }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2.5">
      <Icon className="size-4 shrink-0 text-green-400/80" />
      <span className="text-sm text-white/80">{label}</span>
      <span className="ms-auto flex items-center gap-2 text-xs text-white/55">
        {status}
        <StatusDot tone={tone} d={d} />
      </span>
    </li>
  )
}

/** A line of connector path with packets flowing along it. */
function Flow({ d, delaySec = 0 }: { d: string; delaySec?: number }) {
  return (
    <>
      <path d={d} className="stroke-white/10" strokeWidth={2} fill="none" />
      <path
        d={d}
        style={delay(delaySec)}
        className="animate-demo-flow stroke-green-400"
        strokeWidth={2}
        strokeDasharray="2 14"
        strokeLinecap="round"
        fill="none"
      />
    </>
  )
}

function Node({ x, y, icon: Icon, label, big }: { x: number; y: number; icon: LucideIcon; label: string; big?: boolean }) {
  const s = big ? 52 : 40
  return (
    <foreignObject x={x - 60} y={y - s / 2} width={120} height={s + 26}>
      <div className="flex flex-col items-center gap-1">
        <span
          className={cn(
            'grid place-items-center rounded-xl ring-1',
            big
              ? 'size-[52px] bg-green-400/15 text-green-400 ring-green-400/40 shadow-glow'
              : 'size-10 bg-white/[0.06] text-white/80 ring-white/15',
          )}
        >
          <Icon className={big ? 'size-6' : 'size-5'} />
        </span>
        <span className="text-[0.65rem] leading-tight whitespace-nowrap text-white/60">{label}</span>
      </div>
    </foreignObject>
  )
}

function Generic({ icon }: { icon?: string | null }) {
  return (
    <div className="relative grid h-60 place-items-center">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{ width: `${7 + i * 4}rem`, height: `${7 + i * 4}rem`, ...delay(i * 0.4) }}
          className="absolute animate-demo-pulse rounded-full border border-green-400/20"
        />
      ))}
      <span className="grid size-20 place-items-center rounded-2xl bg-green-400/15 text-green-400 ring-1 ring-green-400/40 [&_svg]:size-9">
        <DynamicIcon name={icon ?? undefined} />
      </span>
    </div>
  )
}

const demos = {
  'managed-it': (T: Tr) => (
    <div className="space-y-5">
      <ul className="space-y-2">
        <Row icon={Server} label={T('server')} status={T('online')} d={0} />
        <Row icon={Mail} label={T('email')} status={T('online')} d={0.3} />
        <Row icon={ShieldCheck} label={T('backups')} status={T('done')} d={0.6} />
        <Row icon={Laptop} label={T('patches')} status={T('upToDate')} d={0.9} />
      </ul>
      <div className="flex h-16 items-end gap-1.5" dir="ltr">
        {[40, 65, 50, 80, 60, 90, 70, 85, 55, 75, 95, 68].map((h, i) => (
          <span
            key={i}
            style={{ height: `${h}%`, ...delay(i * 0.12) }}
            className="flex-1 origin-bottom animate-demo-eq rounded-t bg-gradient-to-t from-green-600/40 to-green-400/90 [animation-duration:2.4s]"
          />
        ))}
      </div>
    </div>
  ),

  network: (T: Tr) => (
    <svg viewBox="0 0 320 240" className="h-auto w-full">
      <Flow d="M160 30 V 92" />
      <Flow d="M160 120 V 150" delaySec={0.2} />
      <Flow d="M160 150 C 160 170, 60 160, 60 196" delaySec={0.4} />
      <Flow d="M160 150 V 196" delaySec={0.5} />
      <Flow d="M160 150 C 160 170, 260 160, 260 196" delaySec={0.6} />
      <Node x={160} y={22} icon={Globe} label={T('internet')} />
      <Node x={160} y={106} icon={ShieldCheck} label={T('firewall')} big />
      <Node x={60} y={200} icon={Wifi} label={T('wifi')} />
      <Node x={160} y={200} icon={Laptop} label={T('office')} />
      <Node x={260} y={200} icon={Camera} label={T('cameras')} />
      <foreignObject x={206} y={92} width={110} height={30}>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[0.65rem] text-white/70">
          <Cable className="size-3 text-green-400" />
          {T('switch')}
        </span>
      </foreignObject>
    </svg>
  ),

  'help-desk': (T: Tr) => (
    <div className="space-y-3">
      {(
        [
          ['t1', 'resolved', 'ok'],
          ['t2', 'inProgress', 'busy'],
          ['t3', 'new', 'new'],
        ] as const
      ).map(([k, s, tone], i) => (
        <div
          key={k}
          style={delay(i * 0.5)}
          className="flex animate-demo-in items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] p-3.5"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-xs font-bold text-white/60">
            #{1042 + i}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-white/85">{T(k)}</span>
            <span className="text-xs text-white/45">{T(`${k}Who`)}</span>
          </span>
          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] font-semibold',
              tone === 'ok' && 'bg-green-400/15 text-green-400',
              tone === 'busy' && 'bg-amber-400/15 text-amber-300',
              tone === 'new' && 'bg-sky-400/15 text-sky-300',
            )}
          >
            {T(s)}
          </span>
        </div>
      ))}
      <div className="flex items-center gap-3 pt-2 text-xs text-white/55">
        <Headset className="size-4 text-green-400" />
        {T('agent')}
        <span className="ms-0.5 inline-block h-3 w-px animate-demo-blink bg-green-400" />
      </div>
    </div>
  ),

  'call-center': (T: Tr) => (
    <div className="space-y-5">
      <div className="flex items-center gap-4 rounded-2xl border border-green-400/20 bg-green-400/[0.06] p-4">
        <span className="grid size-11 place-items-center rounded-full bg-green-400 text-forest-950">
          <Headset className="size-5" />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">{T('onCall')}</p>
          <p className="text-xs text-white/55">{T('caller')}</p>
        </div>
        <div className="flex h-9 items-center gap-1" dir="ltr">
          {[0.2, 0.5, 0.1, 0.7, 0.3, 0.6, 0.15, 0.45].map((d, i) => (
            <span key={i} style={delay(d)} className="h-full w-1 animate-demo-eq rounded-full bg-green-400" />
          ))}
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-2.5">
        {(
          [
            ['a1', 'available', 'ok'],
            ['a2', 'busy', 'busy'],
            ['a3', 'available', 'ok'],
            ['a4', 'busy', 'busy'],
          ] as const
        ).map(([a, s, tone], i) => (
          <li key={a} className="flex items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
            <StatusDot tone={tone} d={i * 0.3} />
            <span className="text-sm text-white/80">{T(a)}</span>
            <span className="ms-auto text-[0.7rem] text-white/45">{T(s)}</span>
          </li>
        ))}
      </ul>
    </div>
  ),

  surveillance: (T: Tr) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-forest-800/80 to-forest-950 ring-1 ring-white/10"
          >
            <div className="plus-grid absolute inset-0 opacity-40" />
            <div
              style={delay(n * 0.6)}
              className="absolute inset-x-0 top-0 h-1/4 animate-demo-scan bg-gradient-to-b from-transparent via-green-400/25 to-transparent"
            />
            <span className="absolute start-2 top-1.5 text-[0.6rem] font-semibold text-white/70" dir="ltr">
              CAM 0{n}
            </span>
            <span className="absolute end-2 top-1.5 flex items-center gap-1 text-[0.6rem] font-bold text-red-400">
              <span className="size-1.5 animate-demo-blink rounded-full bg-red-500" />
              REC
            </span>
            <Camera className="absolute start-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-white/15 rtl:translate-x-1/2" />
          </div>
        ))}
      </div>
      <div className="flex animate-demo-in items-center gap-3 rounded-xl border border-green-400/20 bg-green-400/[0.06] px-3.5 py-2.5">
        <DoorOpen className="size-4 text-green-400" />
        <span className="text-sm text-white/80">{T('door')}</span>
        <span className="ms-auto text-xs font-semibold text-green-400">{T('granted')}</span>
      </div>
    </div>
  ),

  cybersecurity: (T: Tr) => (
    <div className="grid grid-cols-[auto_1fr] items-center gap-4">
      <div className="relative grid size-28 place-items-center xl:size-36">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute rounded-full border border-green-400/25"
            style={{ inset: `${i * 11}px` }}
          />
        ))}
        <span className="absolute inset-0 animate-demo-sweep rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgb(0_224_112/0.35)_50deg,transparent_60deg)]" />
        <span className="relative grid size-14 place-items-center rounded-2xl bg-green-400/15 text-green-400 shadow-glow ring-1 ring-green-400/40">
          <ShieldCheck className="size-7" />
        </span>
      </div>
      <ul className="space-y-2">
        {(['b1', 'b2', 'b3'] as const).map((k, i) => (
          <li
            key={k}
            style={delay(i * 0.8)}
            className="flex animate-demo-in items-center gap-2.5 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2"
          >
            <CheckCircle2 className="size-4 shrink-0 text-green-400" />
            <span className="text-[0.8rem] text-white/80">{T(k)}</span>
          </li>
        ))}
        <li className="flex items-center gap-2.5 rounded-xl border border-teal-400/30 bg-teal-400/[0.08] px-3 py-2">
          <Atom className="size-4 shrink-0 animate-demo-sweep text-teal-400 [animation-duration:6s]" />
          <span className="text-[0.8rem] font-semibold text-teal-300">{T('pqc')}</span>
        </li>
      </ul>
    </div>
  ),

  'software-solutions': (T: Tr) => (
    <svg viewBox="0 0 320 240" className="h-auto w-full">
      <Flow d="M70 50 C 120 50, 120 120, 160 120" />
      <Flow d="M250 50 C 200 50, 200 120, 160 120" delaySec={0.3} />
      <Flow d="M70 190 C 120 190, 120 120, 160 120" delaySec={0.5} />
      <Flow d="M250 190 C 200 190, 200 120, 160 120" delaySec={0.7} />
      {(
        [
          [60, 50, 'erp'],
          [260, 50, 'crm'],
          [60, 190, 'hr'],
          [260, 190, 'attendance'],
        ] as const
      ).map(([x, y, k]) => (
        <foreignObject key={k} x={x - 48} y={y - 18} width={96} height={36}>
          <div className="grid h-full place-items-center rounded-xl bg-white/[0.06] text-xs font-semibold text-white/80 ring-1 ring-white/15">
            {T(k)}
          </div>
        </foreignObject>
      ))}
      <foreignObject x={110} y={94} width={100} height={52}>
        <div className="grid h-full place-items-center rounded-2xl bg-green-400/15 text-center text-[0.7rem] leading-tight font-bold text-green-400 shadow-glow ring-1 ring-green-400/40">
          {T('hub')}
        </div>
      </foreignObject>
    </svg>
  ),

  maintenance: (T: Tr) => (
    <div className="space-y-3">
      {/* On the bench: a motherboard under chip-level repair, with the scan line passing over it. */}
      <div className="rounded-2xl border border-green-400/20 bg-green-400/[0.05] p-3.5">
        <div className="flex items-center gap-2 text-xs">
          <Cpu className="size-4 text-green-400" />
          <span className="font-semibold text-white/85">{T('bench')}</span>
          <span className="ms-auto text-white/50">{T('benchJob')}</span>
        </div>
        <div className="mt-3 flex items-center gap-4">
          <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-forest-950/60" dir="ltr">
            <svg viewBox="0 0 112 80" className="absolute inset-0 size-full">
              <g className="stroke-white/15" strokeWidth={1.5} fill="none">
                <path d="M8 20h30M8 40h30M8 60h30M74 20h30M74 40h30M74 60h30M56 8v14M56 58v14" />
              </g>
              <rect x={38} y={22} width={36} height={36} rx={4} className="fill-white/[0.06] stroke-green-400/70" strokeWidth={1.5} />
              <rect x={48} y={32} width={16} height={16} rx={2} className="animate-demo-pulse fill-green-400/40" />
              {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={10 + i * 7} y={66} width={4} height={8} rx={1} className="fill-white/15" />
              ))}
            </svg>
            <div className="absolute inset-x-0 top-0 h-1/4 animate-demo-scan bg-gradient-to-b from-transparent via-green-400/30 to-transparent" />
          </div>
          <ol className="min-w-0 flex-1 space-y-1.5 text-xs">
            {(
              [
                ['diagnose', 'ok'],
                ['repair', 'busy'],
                ['test', 'new'],
              ] as const
            ).map(([k, tone], i) => (
              <li key={k} className="flex items-center gap-2 text-white/70">
                <StatusDot tone={tone} d={i * 0.3} />
                <span className="truncate">{T(k)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <ul className="space-y-2">
        {(
          [
            [Laptop, 'laptop', 'ready', 'ok'],
            [Printer, 'printer', 'testing', 'busy'],
            [Server, 'server', 'partsIn', 'new'],
          ] as const
        ).map(([Icon, k, st, tone], i) => (
          <li
            key={k}
            style={delay(i * 0.5)}
            className="flex animate-demo-in items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3.5 py-2"
          >
            <Icon className="size-4 shrink-0 text-green-400/80" />
            <span className="min-w-0 flex-1 truncate text-sm text-white/80">{T(k)}</span>
            <span
              className={cn(
                'shrink-0 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold',
                tone === 'ok' && 'bg-green-400/15 text-green-400',
                tone === 'busy' && 'bg-amber-400/15 text-amber-300',
                tone === 'new' && 'bg-sky-400/15 text-sky-300',
              )}
            >
              {T(st)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 pt-1 text-xs text-white/55">
        <ShieldCheck className="size-4 text-green-400" />
        {T('warranty')}
      </div>
    </div>
  ),
} satisfies Record<string, (T: Tr) => ReactNode>
