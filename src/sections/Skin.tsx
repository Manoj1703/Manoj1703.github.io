import { useMemo, useRef } from 'react'
import { projects } from '../content'
import { gsap, reducedMotion } from '../lib/motion'
import { useGsap } from '../lib/hooks'
import { Label } from '../ui/Text'
import { WireBrowser } from './hero/WireBrowser'

const cafe = projects.find((p) => p.slug === 'brew-and-co') ?? projects[0]
const SCORES = ['Performance', 'Accessibility', 'Best practices', 'SEO']

/**
 * Act 3 "Skin" (pinned, ~200vh): the wireframe from Act 2 fills in from left to right.
 * Grey bars become real text, empty image boxes fade into generated illustrations and a
 * colour wash sweeps across, while a Lighthouse readout climbs to 100.
 */
export function Skin() {
  const reduced = reducedMotion()
  const browser = useMemo(() => <WireBrowser skin />, [])
  const score = useRef<HTMLSpanElement>(null)

  const root = useGsap(() => {
    const el = root.current!
    const wires = gsap.utils.toArray<SVGElement>('[data-browser] [data-wire]', el)
    const skins = gsap.utils.toArray<SVGElement>('[data-browser] [data-skin]', el)
    const sweep = el.querySelector('[data-sweep]')

    if (reducedMotion()) {
      // Final state only: skinned site, full score.
      gsap.set(wires, { opacity: 0 })
      gsap.set(sweep, { attr: { width: 1200 } })
      return
    }

    const mobile = window.matchMedia('(max-width: 767px)').matches
    const counters = el.querySelectorAll<HTMLElement>('[data-score]')
    const bars = el.querySelectorAll('[data-score-bar]')
    const at = (n: Element) => 0.5 + Number((n as HTMLElement).dataset.x ?? 0) * 6.5

    gsap.set(skins, { opacity: 0 })
    gsap.set(sweep, { attr: { width: 0 } })

    const o = { v: 0 }
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: `+=${mobile ? 100 : 200}%`, pin: true, scrub: 1 },
    })

    // Colour wash and the scan line that leads it.
    tl.to(sweep, { attr: { width: 1200 }, duration: 6.5, ease: 'power1.inOut' }, 0.5)
      .fromTo('[data-scan]', { left: '0%', opacity: 1 }, { left: '100%', duration: 6.5, ease: 'power1.inOut' }, 0.5)
      .to('[data-scan]', { opacity: 0, duration: 0.6 }, 7)
      .fromTo('[data-skin-fill]', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 6.5, ease: 'power1.inOut' }, 0.5)

    // Each placeholder hands over to its finished twin as the sweep passes its left edge.
    wires.forEach((w) => tl.to(w, { opacity: 0, duration: 0.6 }, at(w)))
    skins.forEach((s) => {
      const img = s.hasAttribute('data-img')
      tl.fromTo(s, img ? { opacity: 0, scale: 0.96, transformOrigin: '50% 50%' } : { opacity: 0, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: img ? 1.2 : 0.8, ease: 'power2.out' }, at(s) + (img ? 0.6 : 0.2))
    })

    // Lighthouse readout: 0 → 100 with scroll.
    tl.to(o, {
      v: 100, duration: 8, ease: 'power1.inOut',
      onUpdate: () => {
        const t = String(Math.round(o.v)).padStart(3, '0')
        if (score.current) score.current.textContent = t
        counters.forEach((c) => { c.textContent = t })
      },
    }, 0.5)
      .fromTo(bars, { scaleX: 0 }, { scaleX: 1, duration: 8, ease: 'power1.inOut', stagger: 0.05 }, 0.5)
      .to({}, { duration: 1 }) // short hold on the finished site before unpinning
  }, [])

  return (
    <section
      ref={root}
      id="skin"
      aria-labelledby="skin-title"
      className={`relative overflow-hidden border-t border-line ${reduced ? 'py-24' : 'h-[100svh]'}`}
    >
      <div className="wrap flex h-full flex-col pb-6 pt-24 md:pb-10">
        <div className="flex items-end justify-between">
          <Label>Skin</Label>
          <span className="hud text-muted">Concept / {cafe.title}</span>
        </div>

        {/* Heading fills left to right with the sweep: outline underneath, solid copy on top. */}
        <h2 id="skin-title" className="display relative mt-2 whitespace-nowrap text-[17vw] md:text-[min(12.5vw,19vh)]">
          <span style={{ color: 'transparent', WebkitTextStroke: '1px var(--fg)' }}>Skin</span>
          <span aria-hidden data-skin-fill className="absolute inset-0 text-fg" style={reduced ? undefined : { clipPath: 'inset(0 100% 0 0)' }}>Skin</span>
        </h2>

        <div className="mt-4 grid flex-1 grid-cols-1 content-start gap-6 md:mt-6 md:grid-cols-12 md:content-center">
          {/* Copy and the Lighthouse readout. */}
          <div className="order-2 md:order-1 md:col-span-4">
            <p className="max-w-sm text-base md:text-lg">
              Visitors decide in seconds whether you look trustworthy. A site that looks sharp and loads fast on any phone earns that trust. Clear next steps then turn those visitors into calls, bookings and enquiries.
            </p>

            <div className="mt-6 border-t border-line pt-4 md:mt-10 md:pt-5">
              <div className="flex items-end justify-between gap-4">
                <span className="hud text-muted">Lighthouse<span className="hidden md:inline"> / target</span></span>
                <span className="display text-[12vw] leading-none text-signal md:text-[4.6vw]">
                  <span ref={score}>{reduced ? '100' : '000'}</span>
                </span>
              </div>
              <ul className="mt-4 hidden space-y-2 md:block">
                {SCORES.map((s) => (
                  <li key={s} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1">
                    <span className="hud text-muted">{s}</span>
                    <span data-score className="hud text-fg">{reduced ? '100' : '000'}</span>
                    <span className="col-span-2 block h-px bg-line">
                      <span data-score-bar className="block h-px origin-left bg-signal" style={reduced ? undefined : { transform: 'scaleX(0)' }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* The same browser, now being skinned. */}
          <div className="order-1 md:order-2 md:col-span-8 md:col-start-5">
            <div data-browser style={{ borderRadius: '1.2% / 1.9%' }} className="relative mx-auto w-full overflow-hidden md:max-w-[calc((100svh_-_340px)*1.58)]">
              {browser}
              {!reduced && (
                <span data-scan aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-accent" style={{ left: 0, boxShadow: '0 0 24px 6px color-mix(in srgb, var(--accent) 45%, transparent)' }}>
                  <span className="absolute inset-y-0 right-0 w-[12vw]" style={{ background: 'linear-gradient(to left, color-mix(in srgb, var(--accent) 25%, transparent), transparent)' }} />
                </span>
              )}
            </div>
            <div className="mt-3 flex justify-between">
              <span className="hud text-muted">{cafe.url}</span>
              <span className="hud hidden text-muted md:inline">{cafe.kind}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
