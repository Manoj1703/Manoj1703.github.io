import { Component, lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { services } from '../content'
import { gsap, reducedMotion } from '../lib/motion'
import { useInView, useIso, useOnScreen } from '../lib/hooks'
import { prefillContact } from '../lib/store'
import { sfx } from '../lib/sound'
import { Accordion } from '../ui/Accordion'
import { Pill } from '../ui/Buttons'
import { Crosses, Label } from '../ui/Text'
import { flavourOf, flavourVars } from './offer/themes'

// three.js only loads once the section is close to the viewport.
const FlavourObject = lazy(() => import('./offer/FlavourObject'))

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * 06 / Services as "flavours" (Maná). One package at a time; switching
 * re-themes the whole section in 0.6s by tweening the CSS variables on the
 * section root, swaps the 3D object, and slides the copy through line masks.
 */
export function Services() {
  const n = services.length
  const [index, setIndex] = useState(0) // selected package (theme, tabs, 3D)
  // Package whose copy is on screen (lags behind `index` during the swap); k bumps on every swap.
  const [swap, setSwap] = useState({ i: 0, k: 0 })
  const shown = swap.i
  const setShown = (i: number) => setSwap((s) => ({ i, k: s.k + 1 }))
  const root = useRef<HTMLElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const swapping = useRef<gsap.core.Tween | null>(null)
  const first = useRef(true)
  const uid = useId()
  const [nearRef, near] = useInView<HTMLDivElement>('400px 0px 400px 0px')
  const [stageRef, onScreen] = useOnScreen<HTMLDivElement>()
  const reduced = useMemo(() => reducedMotion(), [])

  const service = services[index]
  const copy = services[shown]
  const flavour = flavourOf(service)
  // Initial variables only; later changes are tweened by GSAP, not React.
  const initialVars = useMemo(() => flavourVars(flavourOf(services[0])), [])

  /** Select a package by absolute index (wraps around). */
  const select = useCallback((i: number, focusTab = false) => {
    const next = ((i % n) + n) % n
    setIndex((cur) => {
      if (cur !== next) sfx.snap()
      return next
    })
    if (focusTab) requestAnimationFrame(() => tabRefs.current[next]?.focus())
  }, [n])

  // Re-theme: tween every CSS variable on the section root together.
  useEffect(() => {
    const el = root.current
    if (!el) return
    if (first.current) { first.current = false; return }
    const t = gsap.to(el, { ...flavourVars(flavourOf(services[index])), duration: reduced ? 0 : 0.6, ease: 'power2.inOut', overwrite: 'auto' })

    // Copy: slide the old lines up out of their masks, then swap.
    const lines = el.querySelectorAll('[data-swap]')
    swapping.current?.kill()
    if (reduced || !lines.length) { setShown(index); return () => { t.kill() } }
    swapping.current = gsap.to(lines, {
      yPercent: -110, duration: 0.22, ease: 'power2.in', stagger: 0.015, overwrite: true,
      onComplete: () => setShown(index),
    })
    gsap.to(el.querySelector('[data-swap-fade]'), { opacity: 0, y: -12, duration: 0.2, ease: 'power2.in', overwrite: true })
    return () => { t.kill() }
  }, [index, reduced])

  // ...and slide the new copy up from below once it has rendered.
  useIso(() => {
    const el = root.current
    if (!el || reduced || first.current) return
    const lines = el.querySelectorAll('[data-swap]')
    gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.035, overwrite: true })
    gsap.fromTo(el.querySelector('[data-swap-fade]'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', delay: 0.08, overwrite: true })
  }, [swap.k])

  // Entrance: the copy rises out of its masks the first time the section is in view.
  useIso(() => {
    const el = root.current
    if (!el || reduced) return
    const ctx = gsap.context(() => {
      gsap.from('[data-swap]', {
        yPercent: 110, duration: 0.6, ease: 'expo.out', stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 65%', once: true },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  // ← → anywhere in the section (except while typing) switches packages.
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const t = e.target as HTMLElement
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return
    e.preventDefault()
    const inTabs = !!t.closest('[role="tablist"]')
    select(index + (e.key === 'ArrowRight' ? 1 : -1), inTabs)
  }

  const prev = services[(index - 1 + n) % n]
  const next = services[(index + 1) % n]
  const panelId = `${uid}-panel`

  return (
    <section
      id="services"
      ref={root}
      onKeyDown={onKey}
      aria-roledescription="carousel"
      aria-label="Services"
      style={initialVars}
      className="wrap relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-bg py-20 text-fg [--line:color-mix(in_srgb,var(--fg)_28%,transparent)] [--muted:color-mix(in_srgb,var(--fg)_72%,transparent)] md:py-24"
    >
      <Crosses inset={16} />

      {/* Header: label, counter and direct-access tabs. */}
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Label>Services</Label>
          <span className="hud tabular-nums opacity-70" aria-hidden>{pad(index + 1)} / {pad(n)}</span>
        </div>
        <div role="tablist" aria-label="Packages" className="flex gap-1 rounded-full border border-line p-1">
          {services.map((s, i) => (
            <button
              key={s.id}
              ref={(b) => { tabRefs.current[i] = b }}
              id={`${uid}-tab-${i}`}
              role="tab"
              type="button"
              aria-selected={i === index}
              aria-controls={panelId}
              tabIndex={i === index ? 0 : -1}
              onClick={() => { sfx.click(); select(i) }}
              className="spring group relative min-h-[44px] rounded-full px-4"
            >
              {/* Fill lives on an inner layer so its fade doesn't fight .spring's transform transition. */}
              <span aria-hidden className={`absolute inset-0 rounded-full transition-[background-color,opacity] duration-[350ms] ease-expo ${i === index ? 'bg-fg' : 'bg-line opacity-0 group-hover:opacity-100'}`} />
              <span className={`hud relative transition-colors duration-[350ms] ease-expo ${i === index ? 'text-bg' : ''}`}>{s.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={`${uid}-tab-${index}`} className="flex flex-1 flex-col">
        <p className="sr-only" aria-live="polite">{`${service.name}: ${service.who}. Starting at ${service.priceINR}. ${service.timeline}.`}</p>
        {/* Stage: huge name behind the 3D object, arrows either side. */}
        <div ref={stageRef} className="relative my-6 flex min-h-[44vh] flex-1 items-center justify-center md:min-h-[44vh]">
          <h2 className="display pointer-events-none select-none self-start text-center md:self-auto text-[16vw] md:text-[13vw]" aria-label={`${copy.name} package`}>
            <span className="line-mask" aria-hidden><span data-swap>{copy.name}</span></span>
          </h2>

          <div ref={nearRef} className="pointer-events-none absolute inset-0 z-10 grid items-end justify-items-center md:place-items-center" aria-hidden>
            <div className="relative aspect-square h-full max-h-[min(40vh,64vw)] md:max-h-[min(56vh,48vw)]">
              {near && (
                <SceneBoundary>
                  <Suspense fallback={<Placeholder />}>
                    <FlavourObject shape={service.shape} color={flavour.object} ring={flavour.fg} active={onScreen} reduced={reduced} />
                  </Suspense>
                </SceneBoundary>
              )}
            </div>
          </div>

          <ArrowButton dir="prev" label={`Previous package: ${prev.name}`} onClick={() => select(index - 1)} />
          <ArrowButton dir="next" label={`Next package: ${next.name}`} onClick={() => select(index + 1)} />
        </div>

        {/* Details: who, price, timeline and CTA on the left; what's included on the right. */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <p className="text-2xl leading-tight md:text-3xl">
              <span className="line-mask"><span data-swap>{copy.who}.</span></span>
            </p>
            <dl className="grid grid-cols-2 gap-6 border-t border-line pt-5">
              <div>
                <dt className="hud opacity-70">Starting at</dt>
                <dd className="mt-1 text-xl font-medium md:text-2xl">
                  <span className="line-mask"><span data-swap>{copy.priceINR} <span className="text-base opacity-70">(from {copy.priceUSD})</span></span></span>
                </dd>
              </div>
              <div>
                <dt className="hud opacity-70">Timeline</dt>
                <dd className="mt-1 text-xl font-medium md:text-2xl">
                  <span className="line-mask"><span data-swap>{copy.timeline}</span></span>
                </dd>
              </div>
            </dl>
            {/* The CTA re-colours per package: the wrapper re-points --fg/--bg for the shared Pill. */}
            <div className="flex flex-wrap items-center gap-4 [--bg:var(--cta-ink)] [--fg:var(--cta)]">
              <Pill onClick={() => prefillContact({ need: service.name })}>Get an exact quote</Pill>
            </div>
            <p className="hud opacity-70">Prices are a starting point. Every quote is fixed before work starts.</p>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <p className="hud mb-3 opacity-70">What’s included</p>
            <div data-swap-fade>
              {/* Keyed so the open row resets when the package changes. */}
              <Accordion key={copy.id} items={copy.included} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** Round spring arrow for previous / next. Positioned by a wrapper so .spring owns the button's transform. */
function ArrowButton({ dir, label, onClick }: { dir: 'prev' | 'next'; label: string; onClick: () => void }) {
  return (
    <div className={`absolute bottom-0 z-20 md:bottom-auto md:top-1/2 md:-translate-y-1/2 ${dir === 'prev' ? 'left-0' : 'right-0'}`}>
      <button
        type="button"
        aria-label={label}
        onClick={() => { sfx.click(); onClick() }}
        className="spring group relative grid h-12 w-12 place-items-center rounded-full md:h-16 md:w-16"
      >
        <span aria-hidden className="absolute inset-0 rounded-full border border-fg transition-colors duration-[350ms] ease-expo group-hover:bg-fg" />
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden className={`relative transition-[color,transform] duration-[350ms] ease-expo group-hover:text-bg ${dir === 'prev' ? 'rotate-180 group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`}>
          <path d="M2 11h18M14 5l6 6-6 6" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
    </div>
  )
}

/** Shown while three.js loads: a soft glossy disc so the stage is never empty. */
function Placeholder() {
  return (
    <div className="absolute inset-[22%] rounded-full opacity-60 blur-2xl [background:radial-gradient(circle_at_35%_30%,color-mix(in_srgb,var(--fg)_70%,transparent),transparent_70%)]" />
  )
}

/** If three.js fails to load or WebGL is unavailable, keep the placeholder instead of breaking the page. */
class SceneBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <Placeholder /> : this.props.children }
}
