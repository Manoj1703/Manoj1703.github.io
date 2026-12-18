import { projects } from '../content'
import { MaskButton } from '../ui/Buttons'
import { Crosses, Label, Reveal } from '../ui/Text'
import { navigate } from './Transition'
import { Results } from './work/Results'
import { Split } from './work/Split'
import { ConceptTag, HudTag } from './work/Tags'

/**
 * 04 / Before → after. The section that sells upgrades: a draggable split slider over
 * the Upgrade concept (old site left, rebuild right) and three result figures below.
 */
export function BeforeAfter() {
  const project = projects.find((p) => p.kind.includes('Upgrade')) ?? projects[0]
  return (
    <section id="before-after" aria-labelledby="ba-title" className="wrap relative border-t border-line py-24 md:py-36">
      <Crosses inset={16} />

      <div className="grid gap-10 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <Label>Before → after</Label>
          <h2 id="ba-title" className="display mt-6 text-[15vw] md:text-[9vw]">
            <Reveal by="words" as="span" className="block">Same business,</Reveal>
            <Reveal by="words" as="span" className="block text-accent" delay={0.1}>new site.</Reveal>
          </h2>
        </div>
        <div className="flex flex-col gap-5 md:col-span-4">
          <div className="flex flex-wrap gap-2">
            <ConceptTag />
            <HudTag>{project.kind}</HudTag>
          </div>
          <Reveal as="p" className="text-lg md:text-xl">{project.summary}</Reveal>
          <p className="hud text-[11px] leading-relaxed text-muted">
            A self-initiated concept, not a real client. Names and figures are illustrative.
          </p>
        </div>
      </div>

      <div className="mt-14 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-5 md:mt-20">
        <p className="hud text-muted">
          <span className="text-fg">{project.title}</span> / {project.url} / {project.timeline}
        </p>
        <MaskButton onClick={() => navigate(`work-${project.slug}`)} className="whitespace-nowrap">
          Read case study<span className="sr-only">: {project.title}</span>
        </MaskButton>
      </div>

      <Split project={project} className="mt-6" />

      <Results results={project.results} className="mt-16 md:mt-24" />
    </section>
  )
}
