import { CircleCheck, FileCheck2 } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { DprsMark } from '@/components/brand/dprs-mark'
import { cn } from '@/lib/utils'

/**
 * Decorative DPRS client-portal dashboard (illustrative numbers, no client data). Shown until a
 * real screenshot (taken from the DPRS demo tenant) is uploaded on the block.
 */
export async function DprsDashboardPreview({ locale, className }: { locale: string; className?: string }) {
  const t = await getTranslations({ locale, namespace: 'Dprs.preview' })
  const fmt = new Intl.NumberFormat(`${locale}-u-nu-latn`)

  const kpis = [
    { label: t('kpi.devices'), value: fmt.format(148), tone: 'text-white' },
    { label: t('kpi.tickets'), value: fmt.format(6), tone: 'text-sky-300' },
    { label: t('kpi.warranty'), value: fmt.format(9), tone: 'text-amber-300' },
    { label: t('kpi.cost'), value: fmt.format(42500), tone: 'text-green-400', unit: t('currency') },
  ]
  const bars = [52, 64, 48, 71, 58, 44]
  const advisor = [
    { label: t('advisor.replace'), n: 4, dot: 'bg-red-400' },
    { label: t('advisor.monitor'), n: 11, dot: 'bg-amber-300' },
    { label: t('advisor.keep'), n: 133, dot: 'bg-green-400' },
  ]
  const tickets = [
    { title: t('tickets.printer'), status: t('status.resolved'), done: true },
    { title: t('tickets.laptop'), status: t('status.progress'), done: false },
    { title: t('tickets.vpn'), status: t('status.resolved'), done: true },
  ]

  return (
    <div aria-hidden className={cn('relative', className)}>
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-forest-950/80 shadow-2xl ring-1 ring-black/20 backdrop-blur-md">
        {/* Window bar */}
        <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
          </span>
          <span className="flex items-center gap-2 text-xs font-semibold text-white/80">
            <DprsMark className="size-4" />
            DPRS
            <span className="font-normal text-white/45">· {t('title')}</span>
          </span>
          <span className="ms-auto flex items-center gap-1.5 text-[0.7rem] text-white/55">
            <span className="size-1.5 rounded-full bg-green-400 motion-safe:animate-pulse" />
            {t('live')}
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-xl bg-white/[0.05] px-3 py-2.5">
                <p className="truncate text-[0.68rem] text-white/50">{k.label}</p>
                <p className={cn('mt-1 text-lg font-bold tabular-nums', k.tone)}>
                  {k.value}
                  {k.unit ? <span className="ms-1 text-[0.65rem] font-medium text-white/45">{k.unit}</span> : null}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-5">
            {/* Monthly cost bars */}
            <div className="rounded-xl bg-white/[0.05] p-3 sm:col-span-3">
              <p className="text-[0.68rem] text-white/50">{t('costChart')}</p>
              <div className="mt-3 flex h-20 items-end gap-2">
                {bars.map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className={cn(
                      'flex-1 rounded-t-md',
                      i === bars.length - 1 ? 'bg-green-400' : 'bg-green-400/30',
                    )}
                  />
                ))}
              </div>
            </div>
            {/* Refresh advisor */}
            <div className="rounded-xl bg-white/[0.05] p-3 sm:col-span-2">
              <p className="text-[0.68rem] text-white/50">{t('advisor.title')}</p>
              <ul className="mt-2.5 space-y-1.5">
                {advisor.map((a) => (
                  <li key={a.label} className="flex items-center gap-2 text-xs text-white/80">
                    <span className={cn('size-2 rounded-full', a.dot)} />
                    {a.label}
                    <span className="ms-auto font-semibold tabular-nums">{fmt.format(a.n)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Tickets */}
          <div className="rounded-xl bg-white/[0.05] p-3">
            <p className="text-[0.68rem] text-white/50">{t('tickets.title')}</p>
            <ul className="mt-2 divide-y divide-white/5">
              {tickets.map((tk) => (
                <li key={tk.title} className="flex items-center gap-2 py-1.5 text-xs text-white/80">
                  <span className="truncate">{tk.title}</span>
                  <span
                    className={cn(
                      'ms-auto shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-semibold',
                      tk.done ? 'bg-green-400/15 text-green-300' : 'bg-sky-400/15 text-sky-300',
                    )}
                  >
                    {tk.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Floating "visit report" chip */}
      <div className="absolute -bottom-5 -start-3 flex items-center gap-2.5 rounded-xl border border-white/10 bg-forest-900/95 px-3.5 py-2.5 shadow-xl sm:-start-6">
        <span className="grid size-8 place-items-center rounded-lg bg-green-400/15 text-green-400">
          <FileCheck2 className="size-4" />
        </span>
        <span>
          <span className="block text-xs font-semibold text-white">{t('visit.title')}</span>
          <span className="flex items-center gap-1 text-[0.68rem] text-white/55">
            <CircleCheck className="size-3 text-green-400" />
            {t('visit.body')}
          </span>
        </span>
      </div>
    </div>
  )
}
