import { useEffect, useRef, useState } from 'react'
import { gsap, reducedMotion } from '../lib/motion'
import { setState } from '../lib/store'

/**
 * Preloader: a square draws itself line by line while a counter runs 000→100,
 * then the square scales up into the hero card. Full run once per session, short on repeat.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    let seen = false
    try { seen = sessionStorage.getItem('mk-loaded') === '1'; sessionStorage.setItem('mk-loaded', '1') } catch { /* no storage */ }
    if (reducedMotion()) { setState({ loaded: true }); setGone(true); return }
    const el = root.current!
    const counter = el.querySelector<HTMLElement>('[data-count]')!
    const sides = el.querySelectorAll<SVGPathElement>('path')
    // Short on purpose: the hero headline is the page's main content (LCP) and waits for this.
    const dur = seen ? 0.6 : 1.2
    const o = { v: 0 }
    const tl = gsap.timeline({
      onComplete: () => { setGone(true) },
    })
    sides.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = `${l}`; p.style.strokeDashoffset = `${l}` })
    tl.to(o, { v: 100, duration: dur, ease: 'power2.inOut', onUpdate: () => { counter.textContent = String(Math.round(o.v)).padStart(3, '0') } }, 0)
      .to(sides, { strokeDashoffset: 0, duration: dur / 4, ease: 'none', stagger: dur / 4 }, 0)
      .add(() => setState({ loaded: true }))
      .to(el.querySelector('[data-box]'), { scale: 9, opacity: 0, duration: 1.0, ease: 'expo.inOut' })
      .to(el.querySelectorAll('[data-fade]'), { opacity: 0, duration: 0.3 }, '<')
      .to(el, { opacity: 0, duration: 0.6, ease: 'power2.in' }, '-=0.45')
    return () => { tl.kill() }
  }, [])
  if (gone) return null
  return (
    <div ref={root} className="fixed inset-0 z-[100] grid place-items-center bg-bg" aria-hidden>
      <svg data-box width="120" height="120" viewBox="0 0 120 120" fill="none" className="text-fg">
        <path d="M1 1H119" stroke="currentColor" />
        <path d="M119 1V119" stroke="currentColor" />
        <path d="M119 119H1" stroke="currentColor" />
        <path d="M1 119V1" stroke="currentColor" />
      </svg>
      <div data-fade className="hud absolute bottom-8 left-[5vw] flex items-end gap-4">
        <span data-count className="display text-[18vw] leading-none md:text-[9vw]">000</span>
        <span className="mb-3 text-muted">Building site…</span>
      </div>
      <div data-fade className="hud absolute right-[5vw] top-8 text-muted">Manoj Karthik / Portfolio 2026</div>
    </div>
  )
}
