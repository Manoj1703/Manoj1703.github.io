import { useEffect, useRef, useState } from 'react'
import { gsap, getLenis, reducedMotion } from '../lib/motion'
import { Decode } from '../ui/Text'

/**
 * Hash routing. Case studies live at #work-<slug>; every other hash is an in-page anchor.
 * navigate() plays the blueprint wipe, swaps the route while covered, then reveals.
 */
const read = () => decodeURIComponent(location.hash.slice(1))
const subs = new Set<(r: string) => void>()
let route = typeof location !== 'undefined' ? read() : ''

export function useRoute() {
  const [r, setR] = useState(route.startsWith('work-') ? route : '')
  useEffect(() => {
    const f = (x: string) => setR(x.startsWith('work-') ? x : '')
    subs.add(f)
    const onHash = () => { route = read(); subs.forEach((s) => s(route)) }
    window.addEventListener('hashchange', onHash)
    return () => { subs.delete(f); window.removeEventListener('hashchange', onHash) }
  }, [])
  return r
}

let cover: ((label: string) => Promise<void>) | null = null
let uncover: (() => void) | null = null

/** Go to a route ('' for home, 'work-slug' for a case study) behind the blueprint wipe. */
export async function navigate(to: string, label = to ? `/work/${to.replace('work-', '')}` : '/home') {
  if (cover) await cover(label.toUpperCase())
  if (to) location.hash = to
  else history.pushState(null, '', location.pathname + location.search)
  route = to
  subs.forEach((s) => s(route))
  getLenis()?.scrollTo(0, { immediate: true })
  window.scrollTo(0, 0)
  requestAnimationFrame(() => uncover?.())
}

export function PageTransition() {
  const el = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState('')
  useEffect(() => {
    cover = (l) => new Promise((res) => {
      setLabel(l)
      if (reducedMotion()) return res()
      gsap.fromTo(el.current, { yPercent: 100, visibility: 'visible' }, { yPercent: 0, duration: 0.6, ease: 'expo.inOut', onComplete: () => setTimeout(res, 250) })
    })
    uncover = () => { if (!reducedMotion()) gsap.to(el.current, { yPercent: -100, duration: 0.6, ease: 'expo.inOut', delay: 0.1 }) }
    return () => { cover = null; uncover = null }
  }, [])
  return (
    <div ref={el} className="fixed inset-0 z-[90] grid place-items-center bg-bg" style={{ visibility: 'hidden' }} aria-hidden>
      <div className="bp-grid" style={{ position: 'absolute', opacity: 0.8 }} />
      <Decode key={label} play={!!label} text={label || ' '} className="relative text-lg text-signal" />
    </div>
  )
}
