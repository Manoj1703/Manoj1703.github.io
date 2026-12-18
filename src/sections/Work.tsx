import { useRef } from 'react'
import { projects, type Project } from '../content'
import { gsap, reducedMotion } from '../lib/motion'
import { useGsap } from '../lib/hooks'
import { sfx } from '../lib/sound'
import { MaskButton } from '../ui/Buttons'
import { Roll } from '../ui/Roll'
import { Crosses, Decode, Label } from '../ui/Text'
import { navigate } from './Transition'
import { BrowserFrame } from './work/BrowserFrame'
import { Ripple } from './work/Ripple'
import { SiteMock } from './work/SiteMock'
import { pad } from './work/Tags'
import { useMedia } from './work/useMedia'

/** HUD metadata line, e.g. "2026 / DESIGN + BUILD / NEXT.JS". */
const meta = (p: Project) => `${p.year} / ${p.role} / ${p.stack.split('·')[0].trim()}`.toUpperCase()

const open = (p: Project) => { sfx.click(); navigate(`work-${p.slug}`) }

/**
 * 05 / Selected work (Act 4 "Launch").
 * Desktop: the section pins and vertical scroll drives the card track sideways (scrubbed,
 * so scrolling back reverses). The first card is a wireframe browser that "zooms out" into
 * place as the section arrives. Mobile and reduced motion: a native scroll-snap carousel
 * with Previous / Next buttons and no pinning.
 */
export function Work() {
  const pinned = useMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)')
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const count = useRef<HTMLSpanElement>(null)
  const n = projects.length

  const root = useGsap(() => {
    const section = root.current
    const tr = track.current
    if (!pinned || !section || !tr) return

    const dist = () => Math.max(0, tr.scrollWidth - section.clientWidth)
    const slide = gsap.to(tr, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${dist()}`,
        pin: true,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (st) => {
          if (bar.current) bar.current.style.transform = `scaleX(${st.progress})`
          if (count.current) count.current.textContent = pad(Math.min(n, Math.floor(st.progress * n) + 1))
        },
      },
    })

    // The finished browser window from the acts above zooms out into the first card.
    gsap.fromTo('[data-intro-frame]', { scale: 1.3, opacity: 0.3 }, {
      scale: 1, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: section, start: 'top bottom', end: 'top top', scrub: 1 },
    })

    // Mock-ups drift inside their frames as they cross the screen (parallax).
    gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
      gsap.fromTo(el, { xPercent: 2.5 }, {
        xPercent: -2.5, ease: 'none',
        scrollTrigger: { trigger: el, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
      })
    })
  }, [pinned])

  // Carousel buttons (mobile / reduced motion): move by one card.
  const step = (dir: 1 | -1) => {
    const tr = track.current
    const card = tr?.querySelector<HTMLElement>('[data-card]')
    if (!tr || !card) return
    sfx.click()
    tr.scrollBy({ left: dir * (card.offsetWidth + 16), behavior: reducedMotion() ? 'auto' : 'smooth' })
  }

  return (
    <section
      id="work"
      ref={root}
      aria-labelledby="work-title"
      className={`relative border-t border-line ${pinned ? 'flex h-[100svh] flex-col overflow-hidden' : 'py-20'}`}
    >
      <Crosses inset={16} />

      {/* Header: label left, counter and progress right. */}
      <div className={`wrap flex items-center justify-between gap-6 ${pinned ? 'pt-[13vh]' : ''}`}>
        <Label>Selected work</Label>
        <div className="hud flex items-center gap-4 text-muted" aria-hidden>
          {pinned ? (
            <>
              <span className="tabular-nums"><span ref={count}>01</span> / {pad(n)}</span>
              <span className="relative block h-px w-24 bg-line md:w-40">
                <span ref={bar} className="absolute inset-0 origin-left bg-fg" style={{ transform: 'scaleX(0)' }} />
              </span>
              <span>Scroll →</span>
            </>
          ) : (
            <span>Swipe →</span>
          )}
        </div>
      </div>

      <div
        ref={track}
        role={pinned ? undefined : 'region'}
        aria-label={pinned ? undefined : 'Projects carousel'}
        tabIndex={pinned ? undefined : 0}
        className={
          pinned
            ? 'flex w-max flex-1 items-center gap-[3vw] px-[5vw] will-change-transform'
            : 'mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[5vw] px-[5vw] pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
        }
      >
        <Intro pinned={pinned} />
        {projects.map((p) => <ProjectCard key={p.slug} project={p} />)}
        {/* Trailing spacer so the last card can settle left of centre. */}
        {pinned && <div aria-hidden className="w-[6vw] shrink-0" />}
      </div>

      {!pinned && (
        <div className="wrap mt-6 flex items-center gap-3">
          <CarouselButton dir={-1} onClick={() => step(-1)} />
          <CarouselButton dir={1} onClick={() => step(1)} />
        </div>
      )}
    </section>
  )
}

/** First panel: a thin wireframe browser holding the section title. */
function Intro({ pinned }: { pinned: boolean }) {
  return (
    <div data-card className={`relative shrink-0 snap-start ${pinned ? 'w-[min(34vw,calc((100svh-300px)*0.85))]' : 'w-[85vw]'}`}>
      <div data-intro-frame className="relative flex aspect-[4/5] flex-col rounded-[14px] border border-line md:aspect-[5/6]">
        <div className="flex h-10 items-center gap-1.5 border-b border-line px-4" aria-hidden>
          <i className="h-2 w-2 rounded-full border border-line" />
          <i className="h-2 w-2 rounded-full border border-line" />
          <i className="h-2 w-2 rounded-full border border-line" />
          <span className="hud ml-3 text-[10px] text-muted">/WORK</span>
        </div>
        <div className="flex flex-1 flex-col justify-between p-6 md:p-8">
          <Decode as="p" className="max-w-[22ch] text-signal" text="The finished build becomes the frame for real projects" />
          <div>
            <h2 id="work-title" className="display text-[13vw] md:text-[3.8vw]">Selected<br />work</h2>
            <p className="mt-5 max-w-[30ch] text-muted">
              This site, plus {projects.filter((p) => p.kind.startsWith('Concept')).length} practice concepts while I take on my first clients. The first two get an introductory price. Hover to preview, click to read the case study.
            </p>
          </div>
        </div>
        <Crosses inset={-7} />
      </div>
    </div>
  )
}

function ProjectCard({ project: p }: { project: Project }) {
  return (
    <article
      data-card
      aria-labelledby={`work-${p.slug}-title`}
      className="group roll-host relative shrink-0 snap-start w-[85vw] md:w-[min(44vw,calc((100svh-400px)*1.6))]"
    >
      {/* The image is a mouse/touch shortcut; keyboard users get the button below. */}
      <div data-cursor="VIEW" className="cursor-pointer" onClick={() => open(p)}>
        <BrowserFrame url={`https://${p.url}`} className="transition-[border-color] duration-[350ms] ease-expo group-hover:border-fg">
          <Ripple className="absolute inset-0 transition-transform duration-[600ms] ease-expo group-hover:scale-[1.02]">
            <div data-parallax className="absolute inset-y-0 -inset-x-[3%]">
              <SiteMock project={p} variant="new" />
            </div>
          </Ripple>
        </BrowserFrame>
      </div>

      <div className="mt-5">
        <p className="hud text-muted">{p.kind}</p>
        <h3 id={`work-${p.slug}-title`} className="display mt-2 text-[11vw] md:text-[3.2vw]">
          <Roll text={p.title.toUpperCase()} />
        </h3>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {/* HUD metadata: revealed on hover/focus; always visible on touch screens. */}
          <p className="hud translate-y-2 text-signal opacity-0 transition duration-[350ms] ease-expo group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
            {meta(p)}
          </p>
          <MaskButton onClick={() => open(p)} className="shrink-0 whitespace-nowrap">
            Read case study<span className="sr-only">: {p.title}</span>
          </MaskButton>
        </div>
      </div>
    </article>
  )
}

function CarouselButton({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={dir === 1 ? 'Next project' : 'Previous project'}
      onClick={onClick}
      className="spring grid h-12 w-12 place-items-center rounded-full border border-fg transition-colors duration-[350ms] ease-expo hover:bg-fg hover:text-bg"
    >
      <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden className={dir === 1 ? '' : 'rotate-180'}>
        <path d="M2 11h18M14 5l6 6-6 6" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </button>
  )
}
