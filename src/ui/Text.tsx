import { useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'
import { gsap, reducedMotion, ScrollTrigger, SplitText } from '../lib/motion'
import { useIso } from '../lib/hooks'

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#×:.'

/** HUD text that decodes in like a terminal when it scrolls into view (or when `play` turns true). */
export function Decode({ text, className = '', play, as: Tag = 'span' }: { text: string; className?: string; play?: boolean; as?: ElementType }) {
  const ref = useRef<HTMLElement>(null)
  const [out, setOut] = useState(reducedMotion() ? text : text.replace(/[^ ]/g, '·'))
  useEffect(() => {
    if (reducedMotion()) { setOut(text); return }
    const run = () => {
      let frame = 0
      const total = 18
      const id = setInterval(() => {
        frame++
        const done = Math.floor((frame / total) * text.length)
        setOut([...text].map((c, i) => (c === ' ' || i < done ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join(''))
        if (frame >= total) { clearInterval(id); setOut(text) }
      }, 40)
      return () => clearInterval(id)
    }
    if (play !== undefined) { if (play) return run(); setOut(text.replace(/[^ ]/g, '·')); return }
    const el = ref.current
    if (!el) return
    let stop: (() => void) | undefined
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { stop = run(); io.disconnect() } })
    io.observe(el)
    return () => { io.disconnect(); stop?.() }
  }, [text, play])
  return <Tag ref={ref} className={`hud ${className}`}><span className="sr-only">{text}</span><span aria-hidden>{out}</span></Tag>
}

/** Reveals its text per line (mask slides up) or per word when scrolled into view. */
export function Reveal({ children, by = 'lines', as: Tag = 'div', className = '', delay = 0, start = 'top 85%', immediate = false }: {
  children: ReactNode; by?: 'lines' | 'words' | 'chars'; as?: ElementType; className?: string; delay?: number; start?: string; immediate?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  useIso(() => {
    const el = ref.current
    if (!el || reducedMotion()) return
    const ctx = gsap.context(() => {
      const split = SplitText.create(el, { type: by === 'lines' ? 'lines' : by === 'words' ? 'words,lines' : 'chars,words', mask: by === 'chars' ? 'words' : 'lines', autoSplit: true,
        onSplit(self) {
          const targets = by === 'lines' ? self.lines : by === 'words' ? self.words : self.chars
          return gsap.from(targets, {
            yPercent: 110, duration: by === 'lines' ? 0.6 : 0.8, ease: 'expo.out', stagger: by === 'chars' ? 0.015 : 0.06, delay,
            scrollTrigger: immediate ? undefined : { trigger: el, start, once: true },
          })
        },
      })
      return () => split.revert()
    }, el)
    return () => ctx.revert()
  }, [by, delay, start, immediate])
  return <Tag ref={ref} className={className}>{children}</Tag>
}

/** Number that counts up when scrolled into view. */
export function CountUp({ to, from = 0, decimals = 0, suffix = '', prefix = '', className = '' }: { to: number; from?: number; decimals?: number; suffix?: string; prefix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useIso(() => {
    const el = ref.current
    if (!el) return
    const fmt = (v: number) => `${prefix}${v.toFixed(decimals)}${suffix}`
    if (reducedMotion()) { el.textContent = fmt(to); return }
    const o = { v: from }
    el.textContent = fmt(from)
    const t = gsap.to(o, { v: to, duration: 1.0, ease: 'expo.out', onUpdate: () => { el.textContent = fmt(o.v) },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true } })
    return () => { t.scrollTrigger?.kill(); t.kill() }
  }, [to, from])
  return <span ref={ref} className={className}>{`${prefix}${to.toFixed(decimals)}${suffix}`}</span>
}

/** Four "+" crosshairs at the corners of the nearest positioned parent. */
export function Crosses({ inset = 0 }: { inset?: number }) {
  const s = { top: inset, left: inset, right: inset, bottom: inset }
  return (
    <>
      <span aria-hidden className="cross" style={{ top: s.top, left: s.left }} />
      <span aria-hidden className="cross" style={{ top: s.top, right: s.right }} />
      <span aria-hidden className="cross" style={{ bottom: s.bottom, left: s.left }} />
      <span aria-hidden className="cross" style={{ bottom: s.bottom, right: s.right }} />
    </>
  )
}

/** Section label in HUD mono, e.g. "SELECTED WORK". */
export function Label({ children, className = '' }: { children: string; className?: string }) {
  return <Decode className={`text-muted ${className}`} text={children} />
}

export const refreshScroll = () => ScrollTrigger.refresh()
