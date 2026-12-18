import { useEffect, useRef, type ReactNode } from 'react'
import { gsap } from '../lib/motion'
import { sfx } from '../lib/sound'

export const Arrow = ({ className = '' }: { className?: string }) => (
  <svg className={className} width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
    <path d="M1 7h12M8 2l5 5-5 5" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)

type BtnProps = { children: ReactNode; href?: string; onClick?: () => void; className?: string; type?: 'button' | 'submit'; external?: boolean; disabled?: boolean }

function Base({ children, href, onClick, className, type = 'button', external, disabled, ...rest }: BtnProps & Record<string, unknown>) {
  const click = () => { sfx.click(); onClick?.() }
  if (href) return <a href={href} className={className} onClick={click} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})} {...rest}>{children}</a>
  return <button type={type} className={className} onClick={click} disabled={disabled} {...rest}>{children}</button>
}

/** Mask wipe (Noomo): an inverted copy of the label wipes in from the left, out to the right. */
export function MaskButton(p: BtnProps) {
  const ref = useRef<HTMLElement>(null)
  const leave = () => {
    const el = ref.current
    if (!el) return
    el.classList.add('leaving')
    setTimeout(() => el.classList.remove('leaving'), 350)
  }
  const inner = <>{p.children} <Arrow /></>
  return (
    <Base {...p} className={`mask-btn ${p.className ?? ''}`} ref={ref} onMouseLeave={leave}>
      <span>{inner}</span>
      <span className="mask" aria-hidden>{inner}</span>
    </Base>
  )
}

/** Arrow slide-in pill (Lusion): fill turns accent, label shifts, arrow slides in. */
export function Pill(p: BtnProps) {
  return (
    <Base {...p} className={`pill ${p.className ?? ''}`}>
      <Arrow className="arr" />
      <span className="lbl">{p.children}</span>
    </Base>
  )
}

/** Magnetic: within 80px the element pulls toward the cursor (30%), label a little further. */
export function Magnetic({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(hover: none)').matches) return
    const label = el.querySelector<HTMLElement>('[data-mag-label]')
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      const dx = e.clientX - cx, dy = e.clientY - cy
      const reach = Math.max(r.width, r.height) / 2 + 80
      if (Math.hypot(dx, dy) < reach) {
        gsap.to(el, { x: dx * 0.3, y: dy * 0.3, duration: 0.35, ease: 'expo.out' })
        if (label) gsap.to(label, { x: dx * 0.12, y: dy * 0.12, duration: 0.35, ease: 'expo.out' })
      } else {
        gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' })
        if (label) gsap.to(label, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' })
      }
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  return <div ref={ref} className={`inline-block ${className}`}>{children}</div>
}
