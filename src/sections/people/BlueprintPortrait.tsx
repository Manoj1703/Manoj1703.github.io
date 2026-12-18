import { useRef } from 'react'
import { gsap, reducedMotion } from '../../lib/motion'
import { useIso } from '../../lib/hooks'

const SRC = './img/manoj.webp'
const SRC_SM = './img/manoj-sm.webp'

/**
 * About portrait. A "technical drawing" of the photo (hatched silhouette, construction
 * lines, measurement ticks) sits on top; scrolling scrubs a wipe from top to bottom that
 * removes the drawing and reveals the real cut-out photo against the blueprint grid.
 * Progress lives in one CSS variable (--p, 0–100) that both clip-paths read.
 */
export function BlueprintPortrait() {
  const root = useRef<HTMLElement>(null)
  const readout = useRef<HTMLSpanElement>(null)

  useIso(() => {
    const el = root.current
    if (!el) return
    const setReadout = (p: number) => { if (readout.current) readout.current.textContent = `SCAN ${String(Math.round(p)).padStart(3, '0')}%` }
    if (reducedMotion()) { el.style.setProperty('--p', '100'); setReadout(100); return }
    const o = { p: 0 }
    const ctx = gsap.context(() => {
      gsap.to(o, {
        p: 100,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 70%', end: 'bottom 55%', scrub: 1 },
        onUpdate: () => { el.style.setProperty('--p', o.p.toFixed(2)); setReadout(o.p) },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <figure ref={root} className="relative mx-auto w-full max-w-[500px] pl-9" style={{ '--p': 0 } as React.CSSProperties}>
      <div className="relative" style={{ aspectRatio: '770 / 980' }}>
        {/* The real photo, revealed from the top as --p grows. */}
        <img
          src={SRC}
          srcSet={`${SRC_SM} 385w, ${SRC} 770w`}
          sizes="(min-width: 768px) 36vw, 85vw"
          width={770}
          height={980}
          alt="Manoj Karthik"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain"
          style={{ clipPath: 'inset(0 0 calc(100% - var(--p) * 1%) 0)' }}
        />

        {/* The blueprint drawing, wiped away from the top. */}
        <div aria-hidden className="absolute inset-0" style={{ clipPath: 'inset(calc(var(--p) * 1%) 0 0 0)' }}>
          {/* Hatched silhouette: the photo's alpha used as a mask over diagonal lines. */}
          <div
            className="absolute inset-0"
            style={{
              WebkitMaskImage: `url(${SRC})`, maskImage: `url(${SRC})`,
              WebkitMaskSize: 'contain', maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center', maskPosition: 'center',
              backgroundColor: 'color-mix(in srgb, var(--accent) 14%, transparent)',
              backgroundImage: 'repeating-linear-gradient(-45deg, var(--accent) 0 1px, transparent 1px 7px)',
            }}
          />
          {/* A faint x-ray of the photo so the features read through the hatching. */}
          <img src={SRC_SM} alt="" width={385} height={490} className="absolute inset-0 h-full w-full object-contain opacity-20 grayscale" style={{ filter: 'grayscale(1) contrast(1.6)' }} />
          <Construction />
        </div>

        {/* Scan line riding the wipe edge. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-3 -right-3 h-px bg-accent"
          style={{ top: 'calc(var(--p) * 1%)', opacity: 'calc(1 - var(--p) / 100 * 0.9)', boxShadow: '0 0 12px var(--accent)' }}
        >
          <span ref={readout} className="hud absolute -top-5 right-3 text-[10px] text-accent">SCAN 000%</span>
        </div>
        {/* Frame annotations that stay after the reveal. */}
        <Dimensions />
      </div>

      <figcaption className="hud mt-12 flex justify-between text-[11px] text-muted">
        <span>Fig. 01 / Manoj Karthik</span>
        <span className="text-fg">MK / 1:1</span>
      </figcaption>
    </figure>
  )
}

/** Construction lines over the figure, in the photo's own 770×980 coordinate space. */
function Construction() {
  const s = { vectorEffect: 'non-scaling-stroke' as const }
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 770 980" preserveAspectRatio="xMidYMid meet" fill="none">
      <g stroke="var(--fg)" strokeOpacity="0.35" strokeWidth="1" {...s}>
        {/* thirds and centre axis */}
        <line x1="385" y1="0" x2="385" y2="980" strokeDasharray="6 6" {...s} />
        <line x1="0" y1="327" x2="770" y2="327" strokeDasharray="2 8" {...s} />
        <line x1="0" y1="653" x2="770" y2="653" strokeDasharray="2 8" {...s} />
        <rect x="0.5" y="0.5" width="769" height="979" strokeOpacity="0.2" {...s} />
      </g>
      <g stroke="var(--accent)" strokeWidth="1.2" {...s}>
        {/* head guide */}
        <circle cx="305" cy="190" r="150" {...s} />
        <line x1="285" y1="190" x2="325" y2="190" {...s} />
        <line x1="305" y1="170" x2="305" y2="210" {...s} />
        <line x1="140" y1="235" x2="470" y2="235" strokeDasharray="4 4" {...s} />
        {/* shoulder line with end ticks */}
        <line x1="70" y1="300" x2="700" y2="300" {...s} />
        <line x1="70" y1="288" x2="70" y2="312" {...s} />
        <line x1="700" y1="288" x2="700" y2="312" {...s} />
        {/* waist */}
        <line x1="230" y1="910" x2="640" y2="910" strokeDasharray="10 5" {...s} />
        {/* angle arc at the raised arm */}
        <path d="M150 380 A 90 90 0 0 1 240 290" {...s} />
      </g>
      {/* ruler ticks on the right edge */}
      <g stroke="var(--fg)" strokeOpacity="0.5" {...s}>
        {Array.from({ length: 50 }, (_, i) => (
          <line key={i} x1={770 - (i % 5 === 0 ? 22 : 10)} y1={i * 20} x2="770" y2={i * 20} {...s} />
        ))}
      </g>
    </svg>
  )
}

/** Outer dimension lines (left: height, bottom: width) with small HUD figures. */
function Dimensions() {
  const end = 'absolute h-px w-[11px] bg-[color:color-mix(in_srgb,var(--fg)_60%,transparent)]'
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* height */}
      <div className="absolute -left-7 bottom-0 top-0 w-px bg-[color:color-mix(in_srgb,var(--fg)_40%,transparent)]">
        <i className={`${end} -left-[5px] top-0`} />
        <i className={`${end} -left-[5px] bottom-0`} />
        <span className="hud absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap bg-bg px-1 text-[10px] text-muted">H 980</span>
      </div>
      {/* width */}
      <div className="absolute -bottom-6 left-0 right-0 h-px bg-[color:color-mix(in_srgb,var(--fg)_40%,transparent)]">
        <i className="absolute -top-[5px] left-0 h-[11px] w-px bg-[color:color-mix(in_srgb,var(--fg)_60%,transparent)]" />
        <i className="absolute -top-[5px] right-0 h-[11px] w-px bg-[color:color-mix(in_srgb,var(--fg)_60%,transparent)]" />
        <span className="hud absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-bg px-1 text-[10px] text-muted">W 770</span>
      </div>
    </div>
  )
}
