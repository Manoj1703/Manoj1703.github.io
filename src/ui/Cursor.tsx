import { useEffect, useRef } from 'react'
import { useStore } from '../lib/store'
import { isTouch, reducedMotion } from '../lib/motion'

/** 10px dot with a lagging 36px ring; ring grows to a labelled 96px circle by context. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useStore((s) => s.cursor)
  useEffect(() => {
    if (isTouch()) return
    document.documentElement.classList.add('has-cursor')
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0
    const lerp = reducedMotion() ? 1 : 0.2
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY }
    const tick = () => {
      rx += (x - rx) * lerp; ry += (y - ry) * lerp
      if (dot.current) dot.current.style.transform = `translate(${x}px, ${y}px)`
      if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px)`
      raf = requestAnimationFrame(tick)
    }
    // Elements can set a cursor label declaratively with data-cursor="VIEW".
    const over = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]')
      ring.current?.classList.toggle('big', !!t)
      if (ring.current) ring.current.dataset.label = t?.dataset.cursor ?? ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerover', over)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [])
  return (
    <>
      <div ref={ring} className={`cursor-ring ${label ? 'big' : ''}`} aria-hidden>
        <span>{label}</span>
        <CursorDataLabel ring={ring} />
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden />
    </>
  )
}

// Mirrors data-label into text without re-rendering on every pointer move.
function CursorDataLabel({ ring }: { ring: React.RefObject<HTMLDivElement | null> }) {
  useEffect(() => {
    const el = ring.current
    if (!el) return
    const span = el.querySelector('span')!
    const mo = new MutationObserver(() => { if (!el.classList.contains('big')) span.textContent = ''; else if (el.dataset.label) span.textContent = el.dataset.label })
    mo.observe(el, { attributes: true, attributeFilter: ['data-label', 'class'] })
    return () => mo.disconnect()
  }, [ring])
  return null
}
