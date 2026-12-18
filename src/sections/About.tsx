import { about, site } from '../content'
import { Label, Reveal, CountUp, Crosses, Decode } from '../ui/Text'
import { BlueprintPortrait } from './people/BlueprintPortrait'
import { ToolJar } from './people/ToolJar'

/**
 * 11 / About. Portrait drawn as a blueprint that wipes away on scroll, the story in large
 * type revealed per line, experience numbers that count up, and a jar of tools that tips.
 */
export function About() {
  return (
    <section id="about" className="wrap relative border-t border-line py-28 md:py-36" aria-labelledby="about-title">
      <Crosses inset={10} />
      <div className="flex items-baseline justify-between gap-6">
        <Label>About</Label>
        <Decode className="hidden text-muted md:inline" text={`${site.role} / ${site.location}`} />
      </div>

      <div className="mt-14 grid gap-20 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-5">
          <BlueprintPortrait />
        </div>

        <div className="md:col-span-6 md:col-start-7">
          <Reveal as="h2" by="words" className="display text-[13vw] md:text-[5.6vw]">
            <span id="about-title">Hi, I’m Manoj</span>
          </Reveal>

          <div className="mt-10 space-y-6">
            {about.story.map((line, i) => (
              <Reveal
                key={line}
                as="p"
                by="lines"
                className={`text-[clamp(22px,2.3vw,36px)] font-medium leading-[1.2] tracking-[-0.01em] ${i === 0 ? 'text-fg' : 'text-[color:color-mix(in_srgb,var(--fg)_75%,transparent)]'}`}
              >
                {line}
              </Reveal>
            ))}
          </div>

          <dl className="mt-16 grid grid-cols-2 gap-6 border-t border-line pt-8">
            {site.experience.map((e) => (
              <div key={e.label} className="flex flex-col-reverse">
                <dt className="hud mt-3 text-muted">{e.label}</dt>
                <dd className="display text-[clamp(64px,9vw,136px)] text-accent">
                  <CountUp to={e.n} suffix={e.suffix} />
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-20">
            <div className="mb-4 flex items-baseline justify-between border-b border-line pb-3">
              <h3 className="hud text-fg">Tools I build with</h3>
              <span className="hud text-muted">{String(about.tools.length).padStart(2, '0')} items</span>
            </div>
            <ToolJar tools={about.tools} />
          </div>
        </div>
      </div>
    </section>
  )
}
