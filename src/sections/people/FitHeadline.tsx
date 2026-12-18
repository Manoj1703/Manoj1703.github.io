import { useRef } from 'react'
import { gsap, reducedMotion } from '../../lib/motion'
import { useIso } from '../../lib/hooks'

/**
 * Display headline that scales its font size so the text exactly fills its container's
 * width, then reveals letter by letter (each letter slides up out of its own mask).
 */
export function FitHeadline({ text, className = '' }: { text: string; className?: string }) {
  const box = useRef<HTMLHeadingElement>(null)
  const inner = useRef<HTMLSpanElement>(null)

  useIso(() => {
    const b = box.current, i = inner.current
    if (!b || !i) return
    let lastW = -1
    const fit = () => {
      const cs = getComputedStyle(b)
      const avail = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      if (avail === lastW) return
      lastW = avail
      i.style.fontSize = '100px'
      const w = i.getBoundingClientRect().width
      if (w > 0) i.style.fontSize = `${Math.floor((100 * avail / w) * 100) / 100}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(b)
    // Re-fit once the display font has loaded (fallback metrics differ).
    document.fonts?.ready.then(() => { lastW = -1; fit() })

    let ctx: gsap.Context | undefined
    if (!reducedMotion()) {
      ctx = gsap.context(() => {
        gsap.from(i.querySelectorAll('[data-ch]'), {
          yPercent: 112, duration: 1.0, ease: 'expo.out', stagger: 0.035,
          scrollTrigger: { trigger: b, start: 'top 88%', once: true },
        })
      }, b)
    }
    return () => { ro.disconnect(); ctx?.revert() }
  }, [text])

  return (
    <h2 ref={box} className={`display w-full ${className}`} aria-label={text}>
      <span ref={inner} aria-hidden className="inline-block whitespace-nowrap" style={{ fontSize: '14vw' }}>
        {[...text].map((ch, k) => (
          <span key={k} className="inline-block overflow-hidden pb-[0.04em] align-top">
            <span data-ch className="inline-block whitespace-pre">{ch}</span>
          </span>
        ))}
      </span>
    </h2>
  )
}
