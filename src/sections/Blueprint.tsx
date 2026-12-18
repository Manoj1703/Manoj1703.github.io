import { useMemo, useRef, useState } from 'react'
import { process } from '../content'
import { gsap, reducedMotion } from '../lib/motion'
import { useGsap } from '../lib/hooks'
import { sfx } from '../lib/sound'
import { Label } from '../ui/Text'
import { Callout } from './hero/Callout'
import { WireBrowser } from './hero/WireBrowser'

/** HUD callouts, in the order they decode in once the browser has snapped together. */
const CALLOUTS = [
  { text: 'NAV / 1440×96', x: 46, y: 10.3, dir: 'up' as const },
  { text: 'IMG / 16:9 / WEBP', x: 96, y: 18.4, dir: 'up' as const },
  { text: 'CTA / 48PX / CONTRAST 7.2:1', x: 18.2, y: 50.8, dir: 'right' as const },
  { text: 'GRID / 12 COL / 24 GUTTER', x: 4, y: 90.5, dir: 'down' as const },
]

// Timeline is 10 units long. Assembly finishes at SNAP; callouts follow it.
const SNAP = 0.56
const calloutAt = (p: number) => (p < SNAP + 0.02 ? 0 : Math.min(CALLOUTS.length, 1 + Math.floor((p - SNAP - 0.02) / 0.06)))

// Seeded scatter so the loose parts land in the same places on every visit.
function scatter(i: number) {
  const r = (n: number) => { const v = Math.sin(i * 91.7 + n * 13.3) * 43758.5453; return v - Math.floor(v) }
  return { x: (r(1) - 0.5) * 1500, y: (r(2) - 0.5) * 900, rotation: (r(3) - 0.5) * 80, scale: 0.55 + r(4) * 0.35 }
}

/**
 * Act 2 "Blueprint" (pinned, ~300vh): the loose parts fly in and snap into a wireframe
 * browser, HUD callouts decode in next to each region, and the four process steps
 * advance one per quarter of the scroll.
 */
export function Blueprint() {
  const reduced = reducedMotion()
  const [step, setStep] = useState(reduced ? -1 : 0) // -1 = show every step (reduced motion)
  const [shown, setShown] = useState(reduced ? CALLOUTS.length : 0)
  const pct = useRef<HTMLSpanElement>(null)

  // The SVG is created once; GSAP owns its transforms, so React must not re-render it.
  const browser = useMemo(() => <WireBrowser solids grid />, [])

  const root = useGsap(() => {
    const el = root.current!
    if (reducedMotion()) return
    const mobile = window.matchMedia('(max-width: 767px)').matches
    const pieces = gsap.utils.toArray<SVGGElement>('[data-piece]', el)
    const solids = el.querySelectorAll('[data-solid]')
    const wires = el.querySelectorAll('[data-piece] > g.stroke-fg')
    const svg = el.querySelector('[data-browser] svg')
    const grid = el.querySelector('[data-grid]')

    // Loose-part state.
    pieces.forEach((g, i) => gsap.set(g, { ...scatter(i), transformOrigin: '50% 50%' }))
    gsap.set(solids, { opacity: 1 })
    gsap.set(wires, { opacity: 0.12 })

    let snapped = false
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: el,
        start: 'top top',
        end: `+=${mobile ? 150 : 300}%`,
        pin: true,
        scrub: 1,
        onUpdate: (self) => {
          const p = self.progress
          setStep(Math.min(process.length - 1, Math.floor(p * process.length)))
          setShown(calloutAt(p))
          if (pct.current) pct.current.textContent = String(Math.round(Math.min(1, p / SNAP) * 100)).padStart(3, '0')
          if (p >= SNAP && !snapped) { snapped = true; sfx.snap() }
          else if (p < SNAP - 0.06) snapped = false
        },
      },
    })

    tl.to(pieces, { x: 0, y: 0, rotation: 0, scale: 1, duration: 3.4, ease: 'power3.out', stagger: 0.24 }, 0)
      .to(solids, { opacity: 0, duration: 1.4, stagger: 0.1 }, 3.6)
      .to(wires, { opacity: 1, duration: 1.4, stagger: 0.1 }, 3.6)
      .fromTo(svg, { scale: 1.035 }, { scale: 1, duration: 0.8, ease: 'expo.out', transformOrigin: '50% 50%' }, SNAP * 10)
      .to(grid, { opacity: 1, duration: 0.6 }, 7.4)
      .to(grid, { opacity: 0, duration: 0.8 }, 9)
      .fromTo('[data-bp-title]', { letterSpacing: mobile ? '-0.02em' : '0.12em' }, { letterSpacing: '-0.02em', duration: SNAP * 10, ease: 'power2.out' }, 0)
      .fromTo('[data-bp-bar]', { scaleY: 0 }, { scaleY: 1, duration: 10 }, 0)
  }, [])

  return (
    <section
      ref={root}
      id="blueprint"
      aria-labelledby="bp-title"
      className={`relative overflow-hidden border-t border-line ${reduced ? 'py-24' : 'h-[100svh]'}`}
    >
      <div className="wrap flex h-full flex-col pb-6 pt-24 md:pb-10">
        <div className="flex items-end justify-between">
          <Label>Blueprint</Label>
          <span className="hud text-muted">
            Assembly <span ref={pct} className="text-signal">{reduced ? '100' : '000'}</span>%
          </span>
        </div>

        {/* Outlined display heading: this act is all lines, no fill. */}
        <h2
          id="bp-title"
          data-bp-title
          className="display mt-2 whitespace-nowrap text-[14.5vw] md:text-[min(12.5vw,19vh)]"
          style={{ color: 'transparent', WebkitTextStroke: '1px var(--fg)' }}
        >
          Blueprint
        </h2>

        <div className="mt-4 grid flex-1 grid-cols-1 content-start gap-6 md:mt-6 md:grid-cols-12 md:content-center">
          {/* Process steps (desktop list). */}
          <ol className="relative hidden pl-6 md:col-span-4 md:block" aria-label="How a project runs">
            <span aria-hidden className="absolute bottom-0 left-0 top-0 w-px bg-line" />
            <span aria-hidden data-bp-bar className="absolute left-0 top-0 h-full w-px origin-top bg-accent" style={reduced ? undefined : { transform: 'scaleY(0)' }} />
            {process.map((s, i) => {
              const on = step === -1 || step === i
              return (
                <li key={s.n} className={`py-3 transition-opacity duration-[600ms] ease-expo ${on ? 'opacity-100' : 'opacity-30'}`} aria-current={step === i ? 'step' : undefined}>
                  <div className="flex items-baseline gap-4">
                    <span className="hud text-signal">{s.n}</span>
                    <span className="display text-[2.6vw]">{s.t}</span>
                  </div>
                  <div className="grid transition-[grid-template-rows] duration-[600ms] ease-expo" style={{ gridTemplateRows: on ? '1fr' : '0fr' }}>
                    <p className="max-w-xs overflow-hidden pl-9 pt-2 text-base text-muted">{s.d}</p>
                  </div>
                </li>
              )
            })}
          </ol>

          {/* The browser being assembled, with HUD callouts. */}
          <div className="md:col-span-8 md:col-start-5">
            <div data-browser className="relative mx-auto w-full md:max-w-[calc((100svh_-_340px)*1.58)]">
              {browser}
              <div className="hidden md:block">
                {CALLOUTS.map((c, i) => <Callout key={c.text} {...c} on={shown > i} />)}
              </div>
            </div>
            {/* Mobile: the newest callout as one HUD line instead of overlays. */}
            <p className="hud mt-3 h-4 text-signal md:hidden" aria-hidden>{shown > 0 ? CALLOUTS[shown - 1].text : ''}</p>
          </div>

          {/* Process steps (mobile: one at a time; reduced motion: all). */}
          <ol className="md:hidden" aria-label="How a project runs">
            {process.map((s, i) => (step === -1 || step === i) && (
              <li key={s.n} className="border-t border-line py-4">
                <div className="flex items-baseline gap-3">
                  <span className="hud text-signal">{s.n}</span>
                  <span className="display text-[9vw]">{s.t}</span>
                </div>
                <p className="mt-2 text-base text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
