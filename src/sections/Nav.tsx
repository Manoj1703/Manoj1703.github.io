import { useEffect, useRef, useState } from 'react'
import { site, projects } from '../content'
import { gsap, getLenis, scrollToTarget } from '../lib/motion'
import { setState, useStore } from '../lib/store'
import { sfx, syncHum } from '../lib/sound'
import { Pill } from '../ui/Buttons'
import { Roll } from '../ui/Roll'

const links = [
  { label: 'Work', href: '#work', img: 0 },
  { label: 'Services', href: '#services', img: 1 },
  { label: 'Check your site', href: '#audit', img: 2 },
  { label: 'Estimate', href: '#estimate', img: 0 },
  { label: 'About', href: '#about', img: 1 },
  { label: 'Contact', href: '#contact', img: 2 },
]

export function ThemeSwitch() {
  const mode = useStore((s) => s.mode)
  const next = mode === 'blueprint' ? 'paper' : 'blueprint'
  return (
    <button
      type="button"
      className="spring hud flex h-11 items-center gap-2 rounded-full border border-line bg-bg/60 px-3 backdrop-blur"
      aria-label={`Switch to ${next} theme`}
      onClick={() => { sfx.click(); setState({ mode: next }); syncHum() }}
    >
      <span className="relative h-4 w-7 rounded-full border border-fg">
        <span className="absolute top-[2px] h-2.5 w-2.5 rounded-full bg-fg transition-[left] duration-[350ms] ease-expo" style={{ left: mode === 'blueprint' ? 2 : 13 }} />
      </span>
      <span className="hidden sm:inline">{mode === 'blueprint' ? 'Blueprint' : 'Paper'}</span>
    </button>
  )
}

export function Nav() {
  const [open, setOpen] = useState(false)
  const overlay = useRef<HTMLDivElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const [hoverImg, setHoverImg] = useState<number | null>(null)

  useEffect(() => {
    const el = overlay.current
    if (!el) return
    const lenis = getLenis()
    if (open) {
      lenis?.stop()
      gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.6, ease: 'expo.inOut' })
      gsap.fromTo(el.querySelectorAll('[data-link]'), { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, delay: 0.35 })
      el.querySelector<HTMLElement>('a')?.focus({ preventScroll: true })
    } else {
      lenis?.start()
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const follow = (e: React.PointerEvent) => {
    if (preview.current) gsap.to(preview.current, { x: e.clientX + 24, y: e.clientY - 90, duration: 0.6, ease: 'expo.out' })
  }

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    setTimeout(() => scrollToTarget(href), 50)
  }

  return (
    <>
      <header className="wrap fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 py-4">
        <a href="#top" onClick={go('#top')} className="display whitespace-nowrap text-[15px] tracking-tight text-white mix-blend-difference sm:text-lg">
          {site.name}
        </a>
        <div className="hud hidden items-center gap-2 rounded-full border border-line bg-bg/60 px-4 py-2 backdrop-blur lg:flex">
          <span className="pulse h-2 w-2 rounded-full bg-signal" />
          {site.availability}
        </div>
        <nav className="flex items-center gap-2" aria-label="Main">
          <ThemeSwitch />
          <Pill href="#contact" onClick={() => setOpen(false)} className="max-sm:!hidden">Let’s talk</Pill>
          <button
            type="button"
            className="spring hud flex h-11 items-center gap-2 rounded-full border border-line bg-bg/60 px-4 backdrop-blur"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => { sfx.click(); setOpen((o) => !o) }}
          >
            {open ? 'Close' : 'Menu'}
            <span aria-hidden className="flex gap-[3px]"><i className="h-1 w-1 rounded-full bg-fg" /><i className="h-1 w-1 rounded-full bg-fg" /></span>
          </button>
        </nav>
      </header>

      <div
        id="menu"
        ref={overlay}
        className="wrap fixed inset-0 z-40 flex flex-col justify-end bg-bg pb-10 pt-28"
        style={{ visibility: open ? 'visible' : 'hidden', clipPath: 'inset(0 0 100% 0)' }}
        onPointerMove={follow}
        aria-hidden={!open}
      >
        <div className="bp-grid" />
        <ul className="relative">
          {links.map((l, i) => (
            <li key={l.href} className="overflow-hidden border-b border-line">
              <a
                data-link
                href={l.href}
                tabIndex={open ? 0 : -1}
                onClick={go(l.href)}
                onPointerEnter={() => setHoverImg(l.img)}
                onPointerLeave={() => setHoverImg(null)}
                className="roll-host display flex items-baseline justify-between py-2 text-[11vw] md:text-[6.5vw]"
              >
                <Roll text={l.label} />
                <span className="hud text-muted">0{i + 1}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="hud relative mt-8 flex flex-wrap gap-x-8 text-muted">
          <a className="uline py-3" href={`mailto:${site.email}`}>{site.email}</a>
          <a className="uline py-3" href={site.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          <a className="uline py-3" href={site.github} target="_blank" rel="noreferrer">GitHub</a>
        </div>
        <div
          ref={preview}
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 hidden h-44 w-64 overflow-hidden rounded-xl transition-[opacity,scale] duration-[350ms] ease-expo md:block"
          style={{ opacity: hoverImg === null ? 0 : 1, scale: hoverImg === null ? '0.8' : '1' }}
        >
          {projects.map((p, i) => (
            <div key={p.slug} className="absolute inset-0 grid place-items-center transition-opacity duration-300" style={{ background: p.tint, opacity: hoverImg === i ? 1 : 0 }}>
              <span className="display text-2xl text-white">{p.title}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
