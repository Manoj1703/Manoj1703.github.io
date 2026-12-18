import { useId, useRef, useState, type ReactNode } from 'react'
import { gsap, isTouch, reducedMotion } from '../../lib/motion'

/**
 * Cheap hover ripple + RGB split, no WebGL: an SVG filter (turbulence → displacement,
 * then the red channel and the green/blue channels offset in opposite directions and
 * screened back together). The filter is only attached while hovered, so idle cards
 * cost nothing. Skipped on touch and for reduced motion.
 */
export function Ripple({ children, className = '' }: { children: ReactNode; className?: string }) {
  const fid = `rp${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const disp = useRef<SVGFEDisplacementMapElement>(null)
  const red = useRef<SVGFEOffsetElement>(null)
  const cyan = useRef<SVGFEOffsetElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const [on, setOn] = useState(false)

  const enter = () => {
    if (reducedMotion() || isTouch()) return
    setOn(true)
    tl.current?.kill()
    tl.current = gsap.timeline()
      .to(disp.current, { attr: { scale: 28 }, duration: 0.3, ease: 'power2.out' }, 0)
      .to([red.current, cyan.current], { attr: { dx: (i: number) => (i ? -5 : 5) }, duration: 0.3, ease: 'power2.out' }, 0)
      .to(disp.current, { attr: { scale: 6 }, duration: 1.0, ease: 'expo.out' }, 0.3)
      .to([red.current, cyan.current], { attr: { dx: (i: number) => (i ? -1.5 : 1.5) }, duration: 1.0, ease: 'expo.out' }, 0.3)
    // No endless noise loop: re-rendering the filter every frame while hovered drops frames.
  }
  const leave = () => {
    tl.current?.kill()
    tl.current = gsap.timeline({ onComplete: () => setOn(false) })
      .to(disp.current, { attr: { scale: 0 }, duration: 0.35, ease: 'power2.in' }, 0)
      .to([red.current, cyan.current], { attr: { dx: 0 }, duration: 0.35, ease: 'power2.in' }, 0)
  }

  return (
    <>
      <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden focusable="false">
        <filter id={fid} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves={1} seed={4} result="noise" />
          <feDisplacementMap ref={disp} in="SourceGraphic" in2="noise" scale={0} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feColorMatrix in="d" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset ref={red} in="r" dx={0} result="ro" />
          <feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
          <feOffset ref={cyan} in="gb" dx={0} result="gbo" />
          <feBlend in="ro" in2="gbo" mode="screen" />
        </filter>
      </svg>
      <div
        className={className}
        onPointerEnter={enter}
        onPointerLeave={leave}
        style={{ filter: on ? `url(#${fid})` : undefined }}
      >
        {children}
      </div>
    </>
  )
}
