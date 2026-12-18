import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Project } from '../../content'
import { gsap, reducedMotion } from '../../lib/motion'
import { useInView } from '../../lib/hooks'
import { sfx } from '../../lib/sound'
import { BrowserFrame } from './BrowserFrame'
import { SiteMock, beforeMeta } from './SiteMock'

const clamp = (v: number) => Math.min(100, Math.max(0, v))

/**
 * Before / after split slider. The rebuild sits underneath; the "before" mock is clipped
 * on top up to the handle. Drag anywhere on the image (mouse, pen or touch), or focus the
 * round handle and use the arrow keys, Page Up/Down, Home and End.
 */
export function Split({ project, className = '' }: { project: Project; className?: string }) {
  const [pos, setPos] = useState(50)
  const area = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; touch: boolean; moved: boolean } | null>(null)
  const touched = useRef(false) // stop the intro hint once the visitor takes over
  const [viewRef, seen] = useInView<HTMLDivElement>('0px 0px -30% 0px')
  const before = beforeMeta(project)

  // A short sweep when the slider first scrolls into view, so people see it can move.
  useEffect(() => {
    if (!seen || reducedMotion() || touched.current) return
    const o = { v: 50 }
    const tl = gsap.timeline({ delay: 0.2, onUpdate: () => { if (!touched.current) setPos(o.v) } })
    tl.to(o, { v: 74, duration: 0.6, ease: 'expo.out' })
      .to(o, { v: 32, duration: 1.0, ease: 'expo.inOut' })
      .to(o, { v: 50, duration: 0.6, ease: 'expo.out' })
    return () => { tl.kill() }
  }, [seen])

  const fromX = (clientX: number) => {
    const r = area.current!.getBoundingClientRect()
    return clamp(((clientX - r.left) / r.width) * 100)
  }

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    touched.current = true
    const touch = e.pointerType !== 'mouse'
    drag.current = { id: e.pointerId, touch, moved: false }
    area.current?.setPointerCapture(e.pointerId)
    // Mouse jumps straight to the click; touch waits for a horizontal move so a
    // vertical page swipe that starts on the image does not yank the handle.
    if (!touch) setPos(fromX(e.clientX))
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    d.moved = true
    setPos(fromX(e.clientX))
  }
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (d.moved || !d.touch) sfx.snap()
    drag.current = null
  }

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2
    const map: Record<string, number> = {
      ArrowLeft: pos - step, ArrowDown: pos - step, ArrowRight: pos + step, ArrowUp: pos + step,
      PageDown: pos - 10, PageUp: pos + 10, Home: 0, End: 100,
    }
    if (!(e.key in map)) return
    e.preventDefault()
    touched.current = true
    sfx.click()
    setPos(clamp(map[e.key]))
  }

  const value = Math.round(pos)
  return (
    <figure ref={viewRef} className={`mx-auto w-full max-w-[calc((100svh-140px)*1.6)] ${className}`}>
      <BrowserFrame
        url={project.url}
        urlSlot={<span key={pos > 50 ? 'old' : 'new'} className="inline-block">{pos > 50 ? before.url : `https://${project.url}`}</span>}
      >
        <div
          ref={area}
          data-cursor="DRAG"
          className="absolute inset-0 touch-pan-y select-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onLostPointerCapture={() => { drag.current = null }}
        >
          <SiteMock project={project} variant="new" />
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
            <SiteMock project={project} variant="old" />
          </div>

          {/* Side labels fade as their half is covered. */}
          <span
            className="hud pointer-events-none absolute left-3 top-3 rounded-full px-3 py-1.5 text-[10px] text-fg backdrop-blur-md transition-opacity duration-[350ms] md:left-4 md:top-4 md:text-[11px]"
            style={{ opacity: pos < 18 ? 0 : 1, background: 'color-mix(in srgb, var(--bg) 78%, transparent)' }}
          >
            <span className="md:hidden">Before</span><span className="hidden md:inline">{before.label}</span>
          </span>
          <span
            className="hud pointer-events-none absolute right-3 top-3 rounded-full px-3 py-1.5 text-[10px] text-fg backdrop-blur-md transition-opacity duration-[350ms] md:right-4 md:top-4 md:text-[11px]"
            style={{ opacity: pos > 82 ? 0 : 1, background: 'color-mix(in srgb, var(--bg) 78%, transparent)' }}
          >
            After<span className="hidden md:inline"> · Rebuild</span>
          </span>

          {/* Divider line and the round spring handle. */}
          <div className="pointer-events-none absolute inset-y-0 w-px bg-accent" style={{ left: `${pos}%` }} aria-hidden>
            <span className="absolute inset-y-0 -left-px w-[3px] shadow-[0_0_14px_0_var(--accent)]" />
          </div>
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${pos}%` }}>
            <div
              role="slider"
              tabIndex={0}
              aria-label={`Compare before and after for ${project.title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value}
              aria-valuetext={`${value}% before, ${100 - value}% after`}
              aria-orientation="horizontal"
              onKeyDown={onKey}
              className="spring grid h-14 w-14 cursor-ew-resize place-items-center rounded-full bg-accent text-white shadow-[0_8px_30px_-6px_var(--accent)] hover:scale-[1.04] md:h-16 md:w-16"
            >
              <span aria-hidden className="text-xl leading-none">↔</span>
            </div>
          </div>
        </div>
      </BrowserFrame>
      <figcaption className="hud mt-3 flex flex-wrap justify-between gap-2 text-[11px] text-muted">
        <span>Drag, or focus the handle and use ← →</span>
        <span aria-hidden className="tabular-nums">{String(value).padStart(3, '0')} / 100</span>
      </figcaption>
    </figure>
  )
}
