import type { Project } from '../../content'
import { CountUp } from '../../ui/Text'
import { pad } from './Tags'

/** "6.2s" → { n: 6.2, decimals: 1, suffix: 's' }; anything that is not a plain number returns null. */
function parse(v: string) {
  const m = v.trim().match(/^(\d+(?:\.\d+)?)([a-z%]{0,3})$/i)
  if (!m) return null
  return { n: parseFloat(m[1]), decimals: (m[1].split('.')[1] ?? '').length, suffix: m[2] }
}

/**
 * Three result figures in a thin-ruled row. Numeric values count up (or down, for load
 * time) from their "before" value when scrolled into view; text values are shown as is.
 */
export function Results({ results, className = '' }: { results: Project['results']; className?: string }) {
  return (
    <dl className={`grid border-t border-line md:grid-cols-3 ${className}`}>
      {results.map((r, i) => {
        const to = parse(r.to)
        const from = parse(r.from)
        const long = !to && r.to.length > 10
        return (
          <div key={r.label} className="flex flex-col border-b border-line py-8 md:border-b-0 md:border-l md:px-8 md:py-10 md:first:border-l-0 md:first:pl-0">
            <dt className="hud flex justify-between gap-4 text-muted">
              <span>{r.label}</span>
              <span aria-hidden>R/{pad(i + 1)}</span>
            </dt>
            <dd style={to ? { textTransform: 'none' } : undefined} className={`display mt-8 md:mt-12 ${to ? 'text-[18vw] md:text-[7vw]' : long ? 'text-[9vw] md:text-[2.8vw] md:leading-[1]' : 'text-[12vw] md:text-[4.4vw]'}`}>
              {to ? (
                <CountUp to={to.n} from={from && from.suffix === to.suffix ? from.n : 0} decimals={to.decimals} suffix={to.suffix} />
              ) : (
                r.to
              )}
            </dd>
            <dd className="hud mt-auto flex items-center gap-2 pt-6 text-muted">
              <span>Before</span>
              <span className="line-through decoration-warm">{r.from}</span>
              <span aria-hidden className="h-px w-6 bg-line" />
              <span className="text-signal">{r.to}</span>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
