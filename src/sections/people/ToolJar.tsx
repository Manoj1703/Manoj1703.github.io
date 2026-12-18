import { useEffect, useRef, useState } from 'react'
import { gsap, reducedMotion } from '../../lib/motion'
import { sfx } from '../../lib/sound'
import { chipAngle, chipCenter, flyTo, makeChip, step, type Seg, type World } from './jarPhysics'

const TIP = (118 * Math.PI) / 180 // how far the jar tips (clockwise) when hovered
const DT = 1 / 60

/**
 * A glass jar of tool names on a shelf. Hover (or tap / the button) tips it so the
 * chips pour out onto the floor; leaving tips it back and the chips hop home.
 * Chips are real list items positioned by a tiny custom physics solver (./jarPhysics).
 * Reduced motion: a plain wrapped list of chips.
 */
export function ToolJar({ tools }: { tools: string[] }) {
  const [still] = useState(reducedMotion)
  if (still) {
    return (
      <ul className="flex flex-wrap gap-2" aria-label="Tools I use">
        {tools.map((t) => <li key={t} className={chipClass}>{t}</li>)}
      </ul>
    )
  }
  return <Jar tools={tools} />
}

const chipClass =
  'hud inline-flex h-[26px] select-none items-center whitespace-nowrap rounded-full border border-[color:color-mix(in_srgb,var(--fg)_25%,transparent)] bg-card px-2.5 text-[11px] leading-none text-fg sm:h-[30px] sm:px-3 sm:text-[12px]'

function Jar({ tools }: { tools: string[] }) {
  const stage = useRef<HTMLDivElement>(null)
  const jar = useRef<HTMLDivElement>(null)
  const shelf = useRef<HTMLDivElement>(null)
  const chipEls = useRef<(HTMLLIElement | null)[]>([])
  const [tipped, setTipped] = useState(false)
  // Imperative handles so React state changes can drive the running simulation.
  const api = useRef<{ tip: (on: boolean) => void } | null>(null)

  useEffect(() => {
    const st = stage.current, jr = jar.current, sh = shelf.current
    if (!st || !jr || !sh) return

    const view = { angle: 0 }
    const box = { x0: 16, y0: 64, w: 240, h: 200 }
    const world: World = { w: 0, h: 0, walls: [], chips: [], gravity: 2400 }
    let started = false
    let visible = false
    let raf = 0
    let last = 0
    let acc = 0

    /** Size the jar to the stage and position its DOM. */
    const layout = () => {
      const sw = st.clientWidth
      box.w = Math.round(Math.min(310, Math.max(150, (sw - 24) / 2.25)))
      box.h = Math.round(box.w * 0.8)
      const sh2 = Math.round(box.y0 + box.h + box.h * 0.55 + 36)
      st.style.height = `${sh2}px`
      world.w = sw
      world.h = sh2
      Object.assign(jr.style, { left: `${box.x0}px`, top: `${box.y0}px`, width: `${box.w}px`, height: `${box.h}px` })
      Object.assign(sh.style, { top: `${box.y0 + box.h}px`, width: `${box.x0 + box.w + 8}px` })
    }

    /** Jar walls (left, bottom, right) rotated about the bottom-right corner, plus the shelf. */
    const buildWalls = () => {
      const { x0, y0, w, h } = box
      const px = x0 + w, py = y0 + h
      const cos = Math.cos(view.angle), sin = Math.sin(view.angle)
      const rot = (x: number, y: number) => {
        const dx = x - px, dy = y - py
        return { x: px + dx * cos - dy * sin, y: py + dx * sin + dy * cos }
      }
      const tl = rot(x0, y0), bl = rot(x0, py), br = { x: px, y: py }, tr = rot(px, y0)
      const walls: Seg[] = [{ a: tl, b: bl }, { a: bl, b: br }, { a: br, b: tr }]
      walls.push({ a: { x: 0, y: py + 3 }, b: { x: px + 6, y: py + 3 } }) // shelf
      world.walls = walls
    }

    /** Drop every chip into the jar from above. */
    const spawn = () => {
      world.chips = tools.map((_, i) => {
        const el = chipEls.current[i]
        const w = el?.offsetWidth ?? 90, h = el?.offsetHeight ?? 30
        const x = box.x0 + box.w / 2 + (Math.random() - 0.5) * (box.w * 0.4)
        const y = -40 - i * 34
        return makeChip(x, y, w, h, (Math.random() - 0.5) * 0.6)
      })
    }

    /** Chips that ended up outside the jar hop back in. */
    const refill = () => {
      let k = 0
      for (const c of world.chips) {
        const m = chipCenter(c)
        if (m.x > box.x0 + box.w || m.y > box.y0 + box.h || m.y < box.y0 - 80) {
          flyTo(c, box.x0 + box.w / 2 + (Math.random() - 0.5) * box.w * 0.3, box.y0 - 30 - k * 26, k * 0.05)
          k++
        }
      }
    }

    const render = () => {
      jr.style.transform = `rotate(${view.angle}rad)`
      world.chips.forEach((c, i) => {
        const el = chipEls.current[i]
        if (!el) return
        const m = chipCenter(c)
        // A pill turned 180° has the same outline, so flip it to keep the label upright.
        let a = chipAngle(c)
        if (a > Math.PI / 2) a -= Math.PI
        else if (a < -Math.PI / 2) a += Math.PI
        el.style.transform = `translate3d(${m.x - c.w / 2}px, ${m.y - c.h / 2}px, 0) rotate(${a}rad)`
      })
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      acc += Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      buildWalls()
      while (acc >= DT) { step(world, DT); acc -= DT }
      render()
    }
    const play = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop) } }
    const pause = () => { cancelAnimationFrame(raf); raf = 0 }

    layout()
    buildWalls()

    // Start (and drop the chips in) the first time the jar scrolls into view; pause off screen.
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !started) {
        started = true
        spawn()
        chipEls.current.forEach((el) => el && (el.style.opacity = '1'))
      }
      if (visible) play(); else pause()
    }, { rootMargin: '0px 0px -10% 0px' })
    io.observe(st)

    const ro = new ResizeObserver(() => {
      const before = world.w
      layout()
      buildWalls()
      if (started && Math.abs(before - world.w) > 40) spawn() // big width change: refill cleanly
    })
    ro.observe(st)

    let tween: gsap.core.Tween | null = null
    api.current = {
      tip(on) {
        tween?.kill()
        if (on) {
          sfx.snap()
          tween = gsap.to(view, { angle: TIP, duration: 1.1, ease: 'power3.inOut' })
        } else {
          tween = gsap.to(view, { angle: 0, duration: 0.9, ease: 'expo.out', onComplete: refill })
        }
      },
    }

    return () => { pause(); io.disconnect(); ro.disconnect(); tween?.kill(); api.current = null }
  }, [tools])

  useEffect(() => { api.current?.tip(tipped) }, [tipped])

  return (
    <div>
      <div
        ref={stage}
        className="relative w-full overflow-hidden"
        style={{ height: 420 }}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setTipped(true) }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') setTipped(false) }}
        onPointerDown={(e) => { if (e.pointerType !== 'mouse') setTipped((t) => !t) }}
      >
        {/* Shelf the jar stands on: a thin line with hatching underneath. */}
        <div ref={shelf} aria-hidden className="absolute left-0 h-[10px] border-t border-[color:color-mix(in_srgb,var(--fg)_40%,transparent)]" style={{ backgroundImage: 'repeating-linear-gradient(-45deg, var(--line) 0 1px, transparent 1px 6px)' }} />
        {/* The jar: open-topped glass, rotating about its bottom-right corner. */}
        <div ref={jar} aria-hidden className="absolute origin-bottom-right rounded-b-[18px] border-2 border-t-0 border-[color:color-mix(in_srgb,var(--fg)_50%,transparent)] bg-[color:color-mix(in_srgb,var(--fg)_3%,transparent)] will-change-transform">
          <span className="absolute -left-[6px] -top-[2px] h-[2px] w-[10px] bg-[color:color-mix(in_srgb,var(--fg)_50%,transparent)]" />
          <span className="absolute -right-[6px] -top-[2px] h-[2px] w-[10px] bg-[color:color-mix(in_srgb,var(--fg)_50%,transparent)]" />
          <span className="hud absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] text-muted">Toolbox / {String(tools.length).padStart(2, '0')}</span>
          {/* glass highlight */}
          <span className="absolute bottom-6 left-3 top-6 w-[3px] rounded-full bg-[color:color-mix(in_srgb,var(--fg)_10%,transparent)]" />
        </div>
        <ul aria-label="Tools I use">
          {tools.map((t, i) => (
            <li
              key={t}
              ref={(el) => { chipEls.current[i] = el }}
              className={`${chipClass} absolute left-0 top-0 opacity-0 will-change-transform`}
            >
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button
          type="button"
          className="spring hud inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 hover:border-fg"
          aria-pressed={tipped}
          onClick={() => setTipped((t) => !t)}
        >
          <span aria-hidden className="inline-block transition-transform duration-[350ms] ease-expo" style={{ transform: `rotate(${tipped ? 118 : 0}deg)` }}>⟂</span>
          {tipped ? 'Refill the jar' : 'Tip the jar'}
        </button>
        <p className="hud text-[11px] text-muted" aria-hidden>
          {tipped ? 'Spilled. Move away or tap to refill' : 'Hover or tap the jar to tip it'}
        </p>
      </div>
    </div>
  )
}
