import { useMemo } from 'react'
import { makeParts, type Part, type Tone } from './parts'

/**
 * Static SVG version of the parts pile. Shown while the 3D chunk loads, when WebGL is
 * unavailable, and (as the only version) for visitors who prefer reduced motion.
 */

const fill: Record<Tone, string> = { accent: 'fill-accent', light: 'fill-fg', dark: 'fill-bg stroke-line' }
const inner: Record<Tone, string> = { accent: 'fill-fg', light: 'fill-bg', dark: 'fill-fg' }

function Shape({ p }: { p: Part }) {
  const f = fill[p.tone], c = inner[p.tone]
  switch (p.kind) {
    case 'button':
      return <><rect x="-95" y="-31" width="190" height="62" rx="31" className={f} /><rect x="-40" y="-5" width="80" height="10" rx="5" className={c} /></>
    case 'toggle':
      return <><rect x="-60" y="-30" width="120" height="60" rx="30" className={f} /><circle cx="30" cy="0" r="24" className={c} /></>
    case 'window':
      return (
        <>
          <rect x="-120" y="-80" width="240" height="160" rx="10" className={f} />
          <rect x="-112" y="-72" width="224" height="16" rx="6" className={c} />
          <rect x="-102" y="-38" width="95" height="50" rx="5" className="fill-accent" />
          {[-72, 0, 72].map((x) => <rect key={x} x={x - 31} y="26" width="62" height="36" rx="5" className={c} opacity="0.85" />)}
        </>
      )
    case 'card':
      return <><rect x="-65" y="-80" width="130" height="160" rx="8" className={f} /><rect x="-55" y="-70" width="110" height="90" rx="5" className={p.tone === 'accent' ? c : 'fill-accent'} /><rect x="-50" y="38" width="70" height="9" rx="4.5" className={c} /></>
    case 'phone':
      return <><rect x="-43" y="-85" width="86" height="170" rx="14" className={f} /><rect x="-36" y="-73" width="72" height="146" rx="8" className="fill-accent" /></>
    case 'cursor':
      return <path d="M0 0V155L40 118L68 180L93 169L66 108H115Z" transform="translate(-55 -90)" className={f} strokeLinejoin="round" />
  }
}

export function HeroFallback({ count = 28, className = '' }: { count?: number; className?: string }) {
  // Lay the parts out as a settled pile along the bottom of the card, in three loose rows.
  const placed = useMemo(() => makeParts(count).map((p, i) => {
    const row = i % 3
    const x = 80 + ((p.fx * 0.85 + i * 0.137) % 1) * 1440
    const y = 760 - row * 120 - p.fy * 50
    const r = ((p.rot[2] / Math.PI) * 180) % 90 - 45
    return { p, x, y, r, row }
  }).sort((a, b) => b.row - a.row), [count])

  return (
    <svg viewBox="0 0 1600 800" preserveAspectRatio="xMidYMax slice" className={`absolute inset-0 h-full w-full ${className}`} aria-hidden>
      {placed.map(({ p, x, y, r }) => (
        <g key={p.id} transform={`translate(${x} ${y}) rotate(${r}) scale(${p.s * 0.9})`}>
          <Shape p={p} />
        </g>
      ))}
    </svg>
  )
}
