import { site } from '../content'
import { sfx } from '../lib/sound'
import { Label, Crosses, Reveal } from '../ui/Text'
import { ChatForm } from './people/ChatForm'
import { FitHeadline } from './people/FitHeadline'
import { LocalTime } from './people/LocalTime'
import { copyText, toast } from './people/toast'

/**
 * 13 / Contact. A width-filling "LET’S BUILD", a step-by-step chat form, and the direct
 * routes (click-to-copy email, phone/WhatsApp, LinkedIn, GitHub) with Manoj's live local time.
 */
export function Contact() {
  const copyEmail = async () => {
    sfx.click()
    const ok = await copyText(site.email)
    toast(ok ? 'Email copied' : `Couldn’t copy. It’s ${site.email}`)
  }

  return (
    <section id="contact" className="wrap relative border-t border-line pb-28 pt-24 md:pb-36" aria-label="Contact">
      <Crosses inset={10} />
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <Label>Contact</Label>
        <LocalTime tz={site.timezone} who="Manoj" className="text-muted" />
      </div>

      <FitHeadline text="Let’s build" className="mt-10 text-fg" />

      <div className="mt-16 grid gap-14 md:grid-cols-12 md:gap-6">
        <div className="md:col-span-7">
          <ChatForm />
        </div>

        <aside className="flex flex-col gap-10 md:col-span-4 md:col-start-9" aria-label="Other ways to reach Manoj">
          <Reveal as="p" by="lines" className="text-[clamp(20px,1.8vw,28px)] leading-snug text-[color:color-mix(in_srgb,var(--fg)_80%,transparent)]">
            Tell me about your business and I’ll come back with a plan, a timeline and a price. No jargon, no pressure.
          </Reveal>

          <div>
            <p className="hud mb-2 text-muted">Email · click to copy</p>
            <button
              type="button"
              onClick={copyEmail}
              className="uline break-words text-left text-[clamp(18px,1.6vw,26px)] font-medium leading-tight"
              aria-label={`Copy email address ${site.email}`}
            >
              {site.email}
            </button>
          </div>

          <dl className="grid gap-5 border-t border-line pt-6">
            <div>
              <dt className="hud mb-1 text-muted">Phone / WhatsApp</dt>
              <dd className="flex flex-wrap gap-x-4 gap-y-1 text-lg">
                <a className="uline" href={`tel:${site.phoneHref}`}>{site.phone}</a>
                <a className="uline text-muted hover:text-fg" href={site.whatsapp} target="_blank" rel="noreferrer">Message on WhatsApp ↗</a>
              </dd>
            </div>
            <div>
              <dt className="hud mb-1 text-muted">Elsewhere</dt>
              <dd className="flex flex-wrap gap-x-5 gap-y-1 text-lg">
                <a className="uline" href={site.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
                <a className="uline" href={site.github} target="_blank" rel="noreferrer">GitHub ↗</a>
              </dd>
            </div>
            <div>
              <dt className="hud mb-1 text-muted">Based in</dt>
              <dd className="text-lg">{site.location}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  )
}
