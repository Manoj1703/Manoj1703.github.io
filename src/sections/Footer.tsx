import type { MouseEvent } from 'react'
import { site } from '../content'
import { scrollToTarget } from '../lib/motion'
import { sfx } from '../lib/sound'
import { RollLink } from '../ui/Roll'
import { Crosses } from '../ui/Text'
import { ShipGame } from './people/ShipGame'
import { navigate, useRoute } from './Transition'

const pages = [
  { label: 'Work', href: '#work' },
  { label: 'Services', href: '#services' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
]

const socials = [
  { label: 'LinkedIn', href: site.linkedin },
  { label: 'GitHub', href: site.github },
  { label: 'Email', href: `mailto:${site.email}` },
  { label: 'WhatsApp', href: site.whatsapp },
]

/** Footer: the "Press Space to ship" mini-game, then links, socials and credits. */
export function Footer() {
  const route = useRoute()

  // In-page anchors scroll smoothly with Lenis; from a case study, go home first.
  const onAnchor = (e: MouseEvent<HTMLElement>) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!a) return
    e.preventDefault()
    const href = a.getAttribute('href')!
    if (route) navigate('').then(() => setTimeout(() => scrollToTarget(href), 400))
    else scrollToTarget(href)
  }

  return (
    <footer className="relative z-[1] mt-0 bg-bg" aria-label="Site footer">
      <ShipGame />

      <div className="wrap relative grid gap-12 pb-10 pt-16 md:grid-cols-12 md:gap-6">
        <Crosses inset={10} />
        <div className="md:col-span-5">
          <p className="display text-[13vw] leading-[0.85] md:text-[5.2vw]">{site.name}</p>
          <p className="mt-4 max-w-sm text-muted">{site.subline}</p>
        </div>

        <nav className="md:col-span-2 md:col-start-7" aria-label="Footer">
          <p className="hud mb-4 text-muted">Pages</p>
          <ul className="space-y-1 text-xl" onClick={onAnchor}>
            {pages.map((p) => (
              <li key={p.href}><RollLink href={p.href} className="inline-flex min-h-[44px] items-center">{p.label}</RollLink></li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-2">
          <p className="hud mb-4 text-muted">Socials</p>
          <ul className="space-y-1 text-xl">
            {socials.map((s) => (
              <li key={s.label}>
                <RollLink href={s.href} external={!s.href.startsWith('mailto:')} className="inline-flex min-h-[44px] items-center">{s.label}</RollLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex md:col-span-2 md:justify-end">
          <button
            type="button"
            onClick={() => { sfx.click(); scrollToTarget(0) }}
            className="spring group flex h-fit flex-col items-center gap-3"
            aria-label="Back to top"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full border border-line transition-colors duration-[350ms] ease-expo group-hover:border-accent group-hover:bg-accent group-hover:text-white">
              <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden className="transition-transform duration-[350ms] ease-expo group-hover:-translate-y-0.5">
                <path d="M7 13V1M2 6l5-5 5 5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </span>
            <span className="hud text-muted group-hover:text-fg">Back to top</span>
          </button>
        </div>
      </div>

      <div className="wrap hud flex flex-col gap-2 border-t border-line py-6 text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 {site.name}</span>
        <span>Designed and built by Manoj</span>
        <span>{site.location}</span>
      </div>
    </footer>
  )
}
