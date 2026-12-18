import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { site } from '../content'
import { gsap, reducedMotion } from '../lib/motion'
import { useIso, useOnScreen } from '../lib/hooks'
import { useStore } from '../lib/store'
import { Magnetic, Pill } from '../ui/Buttons'
import { Crosses, Decode } from '../ui/Text'
import { HeroFallback } from './hero/HeroFallback'

// three.js + Rapier live in their own chunk so the headline paints first.
const HeroScene = lazy(() => import('./hero/HeroScene'))

/** WebGL check (some sandboxes and old devices have none). */
function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const isMobile = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches

/** Headline line split into words, each inside its own mask so it can slide up. */
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
          <span data-word className="inline-block will-change-transform">{w}</span>
          {'\u00A0'}
        </span>
      ))}
    </>
  )
}

/** Act 1 "Raw parts": headline, CTA and the playable physics card. */
export function Hero() {
  const root = useRef<HTMLElement>(null)
  const loaded = useStore((s) => s.loaded)
  const [cardRef, onScreen] = useOnScreen<HTMLDivElement>(0.3)
  const [use3D, setUse3D] = useState(false)
  const [ready, setReady] = useState(false)
  const [mobile, setMobile] = useState(isMobile)
  const onReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const on = () => setMobile(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Start fetching the 3D chunk once the headline intro has played (reduced motion: never):
  // parsing three.js + Rapier during the reveal stalls it on slow phones. The static pile shows meanwhile.
  useEffect(() => {
    if (!loaded || reducedMotion() || !hasWebGL()) return
    const t = setTimeout(() => setUse3D(true), 1200)
    return () => clearTimeout(t)
  }, [loaded])

  // Hide the words before first paint, then reveal them per word after the preloader.
  useIso(() => {
    const el = root.current
    if (!el || reducedMotion()) return
    const words = el.querySelectorAll('[data-word]')
    const fades = el.querySelectorAll('[data-hero-fade]')
    const card = el.querySelector('[data-hero-card]')
    const ctx = gsap.context(() => {
      if (!loaded) {
        gsap.set(words, { yPercent: 110 })
        gsap.set(fades, { opacity: 0, y: 16 })
        gsap.set(card, { clipPath: 'inset(8% 6% 8% 6% round 24px)', opacity: 0 })
        return
      }
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 0.6, stagger: 0.03 })
        .fromTo(card, { clipPath: 'inset(8% 6% 8% 6% round 24px)', opacity: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', opacity: 1, duration: 1.0, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.1)
        .fromTo(fades, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.08 }, 0.3)
    }, el)
    return () => ctx.revert()
  }, [loaded])

  return (
    <section ref={root} id="top" className="relative pt-28 md:pt-36" aria-labelledby="hero-title">
      <div className="wrap">
        <div data-hero-fade className="mb-8 flex items-center justify-between md:mb-12">
          <Decode text="Raw parts" className="text-muted" play={loaded} />
          <span className="hud hidden text-muted md:inline">{site.location}</span>
        </div>

        <h1 id="hero-title" className="display text-[11.5vw] md:text-[6.6vw]" style={{ lineHeight: 0.92 }}>
          <span className="block"><Words text={site.heroLines[0]} /></span>
          <span className="block md:pl-[16vw]">
            <span className="text-accent"><Words text={site.heroLines[1].split(' ').slice(0, 2).join(' ')} /></span>
            <Words text={site.heroLines[1].split(' ').slice(2).join(' ')} />
          </span>
        </h1>

        <div className="mt-10 grid items-end gap-8 md:mt-14 md:grid-cols-12 md:gap-6">
          <p data-hero-fade className="max-w-md text-lg text-muted md:col-span-5 md:col-start-1">{site.subline}</p>
          <div data-hero-fade className="md:col-span-4 md:col-start-9 md:justify-self-end">
            <Magnetic>
              <Pill href="#contact" className="text-base"><span data-mag-label>Start a project</span></Pill>
            </Magnetic>
          </div>
        </div>
      </div>

      {/* The physics card: radius 24px, inset 2.5vw. */}
      <div className="relative mx-[2.5vw] mt-12 md:mt-16">
        <div
          ref={cardRef}
          data-hero-card
          data-cursor="GRAB"
          className="relative h-[62vh] overflow-hidden rounded-[24px] border border-line bg-card md:h-[76vh]"
          style={{ backgroundImage: 'radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 60%)' }}
        >
          {/* Static pile: placeholder while loading, permanent for reduced motion / no WebGL. */}
          <div className={`absolute inset-0 transition-opacity duration-700 ease-expo ${ready ? 'opacity-0' : 'opacity-100'}`}>
            <HeroFallback count={mobile ? 16 : 28} />
          </div>
          {use3D && (
            <Suspense fallback={null}>
              <HeroScene active={onScreen} mobile={mobile} onReady={onReady} />
            </Suspense>
          )}

          {/* HUD readouts inside the card (real text, above the canvas, not interactive). */}
          <div className="pointer-events-none absolute inset-x-5 top-5 flex justify-between gap-4 md:inset-x-7 md:top-6">
            <span className="hud text-muted">Parts / {mobile ? 18 : 40}<span className="hidden sm:inline"> · Gravity −9.81</span></span>
            <span className="hud text-fg">{reducedMotion() ? 'Physics / Off' : mobile ? 'Tap to flick' : 'Grab and throw'}</span>
          </div>
        </div>
      </div>

      {/* Below the card: four crosshairs and the scroll cue. */}
      <div className="relative mx-[2.5vw] flex h-28 items-center justify-center md:h-36">
        <Crosses inset={14} />
        <a href="#blueprint" className="group flex flex-col items-center gap-3 p-2" aria-label="Scroll to build">
          <span className="hud text-muted transition-colors duration-[350ms] group-hover:text-fg">Scroll to build</span>
          <span aria-hidden className="relative block h-10 w-px overflow-hidden bg-line">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-fg motion-safe:animate-[scrollcue_1.8s_cubic-bezier(0.16,1,0.3,1)_infinite]" />
          </span>
        </a>
      </div>
      <style>{'@keyframes scrollcue{0%{transform:translateY(-100%)}100%{transform:translateY(200%)}}'}</style>
    </section>
  )
}
