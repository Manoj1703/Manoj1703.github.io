import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, SplitText)
// Phones resize the viewport as the address bar hides; without this, pinned sections jump.
ScrollTrigger.config({ ignoreMobileResize: true })

export const EASE = 'expo.out' // matches cubic-bezier(0.16, 1, 0.3, 1); entrances use this, exits use power2.in
// Timed motion uses three speeds: 0.35s quick (hover, exits), 0.6s standard (reveals, UI), 1.0s slow (hero, big moves).
// Scroll-scrubbed timelines are exempt: their durations are proportions, not seconds.
export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches

let lenis: Lenis | null = null

/** Start Lenis smooth scroll and drive ScrollTrigger from it. Safe to call twice. */
export function startSmoothScroll() {
  if (lenis || reducedMotion()) return lenis
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}
export const getLenis = () => lenis

/** Scroll to an element or y position, using Lenis when it is running. */
export function scrollToTarget(target: string | HTMLElement | number) {
  if (lenis) lenis.scrollTo(target as never, { duration: 1.0 })
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' })
  else (typeof target === 'string' ? document.querySelector(target) : target)?.scrollIntoView({ behavior: 'smooth' })
}

export { gsap, ScrollTrigger, SplitText }
