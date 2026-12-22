import { useRef, type ReactNode } from 'react'
import { projects, type Project } from '../content'
import { gsap, getLenis, reducedMotion, ScrollTrigger } from '../lib/motion'
import { useGsap, useIso } from '../lib/hooks'
import { sfx } from '../lib/sound'
import { RollLink } from '../ui/Roll'
import { Crosses, Decode, Reveal } from '../ui/Text'
import { navigate } from './Transition'
import { BrowserFrame } from './work/BrowserFrame'
import { Results } from './work/Results'
import { SiteMock } from './work/SiteMock'
import { Split } from './work/Split'
import { ConceptTag, HudTag, pad } from './work/Tags'

/** Go home behind the blueprint wipe, then land on the Selected work section. */
async function backToWork() {
  await navigate('')
  // Wait for the home sections to mount and their pins to be measured, then jump.
  setTimeout(() => {
    ScrollTrigger.refresh()
    const el = document.getElementById('work')
    if (!el) return
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(el, { immediate: true, force: true })
    else el.scrollIntoView()
  }, 80)
}

/**
 * Case study page (#work-<slug>): hero with the mock-up, HUD facts, the problem, the
 * process, a before/after slider, results, and a "Next project" panel pulled up by scroll.
 */
export function CaseStudy({ project }: { project: Project }) {
  // Keyed so every animation and the next-panel trigger reset per project.
  return <CaseStudyPage key={project.slug} project={project} />
}

function CaseStudyPage({ project: p }: { project: Project }) {
  const i = projects.findIndex((x) => x.slug === p.slug)
  const next = projects[(i + 1) % projects.length]
  const facts: [string, string][] = [
    [p.kind.startsWith('Concept') ? 'Concept' : 'Project', p.title],
    ['Year', p.year],
    ['Role', p.role],
    ['Stack', p.stack],
    ['Timeline', p.timeline],
  ]

  // Hero mock-up opens from a small inset, echoing the image-expand transition.
  const root = useGsap(() => {
    if (reducedMotion()) return
    gsap.fromTo('[data-hero-mock]', { clipPath: 'inset(14% 18% 14% 18% round 24px)', scale: 1.06 }, {
      clipPath: 'inset(0% 0% 0% 0% round 14px)', scale: 1, duration: 1.2, ease: 'expo.out', delay: 0.45,
    })
  }, [])

  return (
    <article ref={root} aria-labelledby="cs-title" className="relative">
      {/* Hero */}
      <header className="wrap relative pt-[18vh]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <RollLink onClick={backToWork} className="hud min-h-[44px] text-muted hover:text-fg">← Back to all work</RollLink>
          <Decode className="text-muted" text={`Case study ${pad(i + 1)} / ${pad(projects.length)}`} />
        </div>
        <div className="mt-10 flex flex-wrap gap-2">
          {p.kind.startsWith('Concept') && <ConceptTag />}
          <HudTag>{p.kind}</HudTag>
          <HudTag>{p.url}</HudTag>
        </div>
        <h1 id="cs-title" className="display mt-6 text-[17vw] md:text-[12vw]">
          <Reveal by="words" as="span" className="block" immediate delay={0.5}>{p.title}</Reveal>
        </h1>
        <Reveal as="p" className="mt-8 max-w-2xl text-xl md:text-2xl" immediate delay={0.7}>{p.summary}</Reveal>

        <div data-hero-mock className="mt-14 md:mt-20">
          <BrowserFrame url={`https://${p.url}`}>
            <SiteMock project={p} variant="new" />
          </BrowserFrame>
        </div>
      </header>

      {/* HUD facts */}
      <section aria-label="Project facts" className="wrap mt-16 md:mt-24">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-5 md:border-t">
          {facts.map(([k, v], n) => (
            <div key={k} className={`border-t border-line py-6 pr-4 md:border-t-0 md:px-6 md:first:pl-0 md:[&:not(:first-child)]:border-l ${n === facts.length - 1 ? 'col-span-2 md:col-span-1' : ''}`}>
              <dt className="hud text-muted">{pad(n + 1)} · {k}</dt>
              <dd className="mt-3 text-lg leading-snug">{v}</dd>
            </div>
          ))}
        </dl>
        {p.kind.startsWith('Concept') && (
          <p className="hud mt-5 flex max-w-3xl items-start gap-3 text-[11px] leading-relaxed text-muted">
            <span aria-hidden className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-warm" />
            <span>
              <span className="text-warm">Concept project.</span> A self-initiated brief showing how I would approach a business like
              this. Not paid client work: the business, names and figures are illustrative.
            </span>
          </p>
        )}
      </section>

      {/* Problem */}
      <Block n="01" title="The problem">
        <Reveal as="p" className="text-[7vw] leading-[1.12] tracking-[-0.01em] md:text-[3.2vw]">{p.problem}</Reveal>
      </Block>

      {/* Process */}
      <Block n="02" title="The process">
        <ol className="border-b border-line">
          {p.processSteps.map((s, n) => (
            <li key={s} className="grid grid-cols-[3.5rem_1fr] gap-4 border-t border-line py-6 md:grid-cols-[6rem_1fr] md:py-8">
              <span className="hud pt-2 text-signal">{pad(n + 1)}</span>
              <Reveal className="text-xl leading-snug md:text-3xl">{s}</Reveal>
            </li>
          ))}
        </ol>
      </Block>

      {/* Before / after */}
      <Block n="03" title="Before → after" wide>
        <Split project={p} />
      </Block>

      {/* Results */}
      <Block n="04" title={p.kind.startsWith('Concept') ? 'What the design changes' : 'Results'} wide>
        <Results results={p.results} />
        <div className="mt-16 border-t border-line pt-6">
          <RollLink onClick={backToWork} className="hud min-h-[44px] text-muted hover:text-fg">← Back to all work</RollLink>
        </div>
      </Block>

      <NextPanel next={next} />
    </article>
  )
}

/** Numbered content block: HUD label in a narrow left column, content right (or full width). */
function Block({ n, title, wide, children }: { n: string; title: string; wide?: boolean; children: ReactNode }) {
  return (
    <section aria-label={title} className="wrap relative mt-28 md:mt-40">
      <div className={wide ? '' : 'grid gap-8 md:grid-cols-12'}>
        <Decode as="h2" className={`text-muted ${wide ? 'mb-8 block' : 'md:col-span-3'}`} text={`${n} / ${title}`} />
        <div className={wide ? '' : 'md:col-span-9'}>{children}</div>
      </div>
    </section>
  )
}

/**
 * "Next project" panel: a tall scroll area with a sticky screen inside. Scrolling pulls the
 * next mock-up up into view; at 100% it loads the next case study. The sticky screen is also
 * a real button, so a click or Enter works at any point (and is the only path with reduced motion).
 */
function NextPanel({ next }: { next: Project }) {
  const wrap = useRef<HTMLDivElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const pct = useRef<HTMLSpanElement>(null)
  const reveal = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLSpanElement>(null)
  const fired = useRef(false)
  const reduced = reducedMotion()

  const go = () => {
    if (fired.current) return
    fired.current = true
    sfx.snap()
    navigate(`work-${next.slug}`)
  }

  useIso(() => {
    if (reduced || !wrap.current) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrap.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (st) => {
          const v = st.progress
          if (fill.current) fill.current.style.transform = `scaleX(${v})`
          if (pct.current) pct.current.textContent = String(Math.round(v * 100)).padStart(3, '0')
          if (reveal.current) reveal.current.style.clipPath = `inset(${(1 - v) * 100}% 0% 0% 0% round 14px)`
          if (v >= 0.995 && st.direction === 1) go()
        },
      })
      // Title rises in as the panel arrives.
      gsap.fromTo(title.current, { yPercent: 60 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: wrap.current, start: 'top bottom', end: 'top top', scrub: 1 },
      })
    }, wrap)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next.slug, reduced])

  return (
    <div ref={wrap} className={`relative mt-32 border-t border-line md:mt-48 ${reduced ? '' : 'h-[180vh] md:h-[240vh]'}`}>
      <div className={`wrap group relative flex w-full flex-col justify-between overflow-hidden py-10 ${reduced ? 'min-h-[100svh]' : 'sticky top-0 h-[100svh]'}`}>
        {/* The whole screen is one real button; the visuals below are decorative. */}
        <button
          type="button"
          onClick={go}
          data-cursor="VIEW"
          aria-label={`Next project: ${next.title}`}
          className="absolute inset-0 z-10 rounded-none focus-visible:outline-offset-[-8px]"
        />
        <Crosses inset={16} />
        <div className="flex w-full items-center justify-between gap-6 pt-[8vh]" aria-hidden>
          <span className="hud text-muted">Next project · {next.kind}</span>
          <span className="hud text-muted tabular-nums">
            {reduced ? 'Click to open' : <><span ref={pct}>000</span>%</>}
          </span>
        </div>

        <div className="overflow-hidden" aria-hidden>
          <span ref={title} className="display block text-[16vw] transition-colors duration-[350ms] ease-expo group-hover:text-accent md:text-[11vw]">
            {next.title}
          </span>
        </div>

        {/* The next mock-up, revealed bottom-up as you pull. */}
        <div className="relative mx-auto w-full max-w-[68vw] md:max-w-[52vw]" aria-hidden>
          <div className="opacity-25">
            <BrowserFrame url={`https://${next.url}`}><span className="absolute inset-0" /></BrowserFrame>
          </div>
          <div ref={reveal} className="absolute inset-0" style={{ clipPath: reduced ? 'none' : 'inset(100% 0% 0% 0% round 14px)' }}>
            <BrowserFrame url={`https://${next.url}`}><SiteMock project={next} variant="new" /></BrowserFrame>
          </div>
        </div>

        <div className="flex w-full items-center gap-4 pb-[2vh]" aria-hidden>
          <span className="hud shrink-0 text-muted">{reduced ? 'Open' : 'Keep scrolling'}</span>
          <span className="relative block h-px flex-1 bg-line">
            <span ref={fill} className="absolute inset-0 origin-left bg-accent" style={{ transform: reduced ? 'scaleX(1)' : 'scaleX(0)' }} />
          </span>
          <span className="hud shrink-0 text-fg">→</span>
        </div>
      </div>
    </div>
  )
}
