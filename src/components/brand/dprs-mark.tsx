import { useId, type ComponentProps } from 'react'

/** The DPRS product mark (three stacked layers with a message bubble), from the DPRS app's logo. */
export function DprsMark(props: ComponentProps<'svg'>) {
  const id = useId()
  const g = (n: string) => `${id}-${n}`
  return (
    <svg viewBox="22 34 176 182" fill="none" aria-hidden {...props}>
      <defs>
        <linearGradient id={g('t')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8BC34A" />
          <stop offset="100%" stopColor="#4CAF50" />
        </linearGradient>
        <linearGradient id={g('m')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4CAF50" />
          <stop offset="100%" stopColor="#2E7D32" />
        </linearGradient>
        <linearGradient id={g('b')} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2E7D32" />
          <stop offset="100%" stopColor="#1B5E20" />
        </linearGradient>
      </defs>
      <polygon points="110,195 30,155 30,170 110,210 190,170 190,155" fill={`url(#${g('b')})`} opacity="0.9" />
      <polygon points="110,170 30,130 30,148 110,188 190,148 190,130" fill={`url(#${g('m')})`} opacity="0.92" />
      <polygon points="110,40 30,80 110,120 190,80" fill={`url(#${g('t')})`} />
      <polygon points="110,58 52,83 110,108 168,83" fill="white" opacity="0.18" />
      <g transform="translate(82,62)">
        <rect width="36" height="26" rx="5" fill="white" opacity="0.92" />
        <polygon points="10,26 4,36 20,26" fill="white" opacity="0.92" />
        <circle cx="9" cy="13" r="3.5" fill="#2E7D32" />
        <circle cx="18" cy="13" r="3.5" fill="#2E7D32" />
        <circle cx="27" cy="13" r="3.5" fill="#2E7D32" />
      </g>
    </svg>
  )
}
