import { useRef } from 'react'
import { gsap, reducedMotion } from '../../lib/motion'
import { useIso } from '../../lib/hooks'

/** Lighthouse colour bands: red < 50, amber < 90, signal ≥ 90. */
export const scoreColour = (v: number) => (v >= 90 ? 'var(--signal)' : v >= 50 ? 'var(--amber)' : 'var(--warm)')

const R = 52
const C = 2 * Math.PI * R

/**
 * Circular score gauge (0–100). The stroke draws and the number counts up
 * together; `delay` staggers a row of gauges. `value` null means Lighthouse
 * could not score the category, shown as a dash rather than a made-up number.
 */
export function Gauge({ value, label, delay = 0 }: { value: number | null; label: string; delay?: number }) {
  const arc = useRef<SVGCircleElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const v = value ?? 0
  const colour = value === null ? 'var(--muted)' : scoreColour(v)

  useIso(() => {
    const a = arc.current, n = num.current
    if (!a || !n) return
    const end = C * (1 - v / 100)
    if (reducedMotion() || value === null) {
      a.style.strokeDashoffset = String(end)
      n.textContent = value === null ? '–' : String(v)
      return
    }
    const o = { p: 0 }
    const t = gsap.to(o, {
      p: 1, duration: 1.0, delay, ease: 'expo.out',
      onUpdate: () => {
        a.style.strokeDashoffset = String(C - (C - end) * o.p)
        n.textContent = String(Math.round(v * o.p))
      },
    })
    return () => { t.kill() }
  }, [value, delay])

  return (
    <figure className="flex flex-col items-center gap-3">
      <div
        className="relative aspect-square w-full max-w-[150px]"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value === null ? 'Not scored' : `${value} out of 100`}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="2" />
          {/* faint fill tint behind the arc */}
          <circle cx="60" cy="60" r={R - 6} style={{ fill: `color-mix(in srgb, ${colour} 8%, transparent)` }} />
          <circle
            ref={arc}
            cx="60" cy="60" r={R} fill="none" strokeWidth="5" strokeLinecap="round"
            style={{ stroke: colour, strokeDasharray: C, strokeDashoffset: C, transition: 'stroke 0.35s' }}
          />
        </svg>
        <span ref={num} className="display absolute inset-0 grid place-items-center text-4xl tabular-nums md:text-5xl" style={{ color: colour }} aria-hidden>0</span>
      </div>
      <figcaption className="hud text-center text-muted">{label}</figcaption>
    </figure>
  )
}
