export type Condition = 'new' | 'used' | 'refurbished'

const style: Record<Condition, string> = {
  new: 'bg-green-50 text-green-700 ring-green-600/20',
  used: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  refurbished: 'bg-mint-100 text-forest-800 ring-green-600/20',
}

/** New / Used / Refurbished, on the catalogue cards and the product page. */
export function ConditionBadge({ condition, label }: { condition: Condition; label: string }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-normal normal-case ring-1 ring-inset ${style[condition]}`}
    >
      {label}
    </span>
  )
}
