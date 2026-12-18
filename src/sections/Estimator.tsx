import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { estimator } from '../content'
import { gsap, reducedMotion } from '../lib/motion'
import { prefillContact } from '../lib/store'
import { sfx } from '../lib/sound'
import { Pill } from '../ui/Buttons'
import { Crosses, Label, Reveal } from '../ui/Text'
import {
  DEFAULT_CHOICES, briefMessage, estimate, featureIncluded, formatINR, formatWeeks, normalise, pagesLocked, pagesPhrase, type Choices,
} from './offer/estimate'

// Section copy. (Could move to content.ts alongside the rest of the site copy.)
const COPY = {
  title: 'What will it take?',
  intro: 'Pick what you need and watch the timeline and budget update. It takes 20 seconds and you can send the result straight to me.',
  groups: { type: 'Type of site', pages: 'Number of pages', features: 'Features', content: 'Is your content ready?' },
  note: 'Estimate only, prices are a starting point. I confirm an exact, fixed quote after a short call.',
}

const addWeeks = (w: number) => (w ? `+${w < 1 ? `${w * 7} days` : `${formatWeeks(w)} wk`}` : '')

/** 08 / Estimate: a configurator with a sticky live summary. */
export function Estimator() {
  const [raw, setRaw] = useState<Choices>(DEFAULT_CHOICES)
  const choices = normalise(raw)
  const est = useMemo(() => estimate(raw), [raw])
  const uid = useId()

  const set = (patch: Partial<Choices>) => { sfx.click(); setRaw((c) => ({ ...c, ...patch })) }
  const toggle = (id: string) => {
    sfx.click()
    setRaw((c) => ({ ...c, features: c.features.includes(id) ? c.features.filter((f) => f !== id) : [...c.features, id] }))
  }
  const locked = pagesLocked(choices)

  return (
    <section id="estimate" className="wrap relative border-t border-line py-24 md:py-32">
      <Crosses inset={16} />
      <Label>Estimate</Label>
      <Reveal as="h2" by="words" className="display mt-6 max-w-[12ch] text-[13vw] md:text-[9vw]">{COPY.title}</Reveal>

      <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-6">
        {/* Configurator */}
        <div className="flex flex-col gap-10 lg:col-span-7">
          <Reveal as="p" className="max-w-xl text-muted">{COPY.intro}</Reveal>

          <Group n="01" legend={COPY.groups.type}>
            {estimator.types.map((o) => (
              <Chip key={o.id} kind="radio" name={`${uid}-type`} label={o.label} checked={choices.type === o.id} onChange={() => set({ type: o.id })} />
            ))}
          </Group>

          <Group n="02" legend={COPY.groups.pages} hint={locked ? 'A landing page is a single page.' : undefined}>
            {estimator.pages.map((o) => (
              <Chip key={o.id} kind="radio" name={`${uid}-pages`} label={o.label} meta={addWeeks(o.weeks)}
                checked={choices.pages === o.id} disabled={!!locked && o.id !== locked} onChange={() => set({ pages: o.id })} />
            ))}
          </Group>

          <Group n="03" legend={COPY.groups.features} hint="Pick any">
            {estimator.features.map((o) => {
              const included = featureIncluded(choices, o.id)
              return (
                <Chip key={o.id} kind="checkbox" label={o.label} meta={included ? 'Included' : addWeeks(o.weeks)}
                  checked={included || choices.features.includes(o.id)} disabled={included} onChange={() => toggle(o.id)} />
              )
            })}
          </Group>

          <Group n="04" legend={COPY.groups.content}>
            {estimator.content.map((o) => (
              <Chip key={o.id} kind="radio" name={`${uid}-content`} label={o.label} meta={addWeeks(o.weeks)}
                checked={choices.content === o.id} onChange={() => set({ content: o.id })} />
            ))}
          </Group>
        </div>

        {/* Live summary: sticky on desktop, stacks below on mobile. */}
        <aside className="lg:col-span-4 lg:col-start-9" aria-label="Your estimate">
          <div className="relative rounded-[24px] border border-line bg-card p-6 md:p-8 lg:sticky lg:top-24">
            <Crosses inset={12} />
            <p className="hud flex items-center gap-2 text-muted">
              <span className="pulse inline-block h-2 w-2 rounded-full bg-signal" aria-hidden /> Live estimate
            </p>

            <dl className="hud mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-b border-line pb-6 text-muted">
              <dt>Type</dt><dd className="text-right text-fg">{est.type.label}</dd>
              <dt>Pages</dt><dd className="text-right text-fg">{pagesPhrase(est.pages.label)}</dd>
              <dt>Features</dt><dd className="text-right text-fg">{est.features.length ? est.features.map((f) => f.label).join(', ') : choices.type === 'shop' ? 'Shop included' : 'None'}</dd>
              <dt>Content</dt><dd className="text-right text-fg">{est.content.label}</dd>
            </dl>

            {/* aria-live reads the final values once; the tweened text is hidden from screen readers. */}
            <p className="sr-only" aria-live="polite">
              {`Estimate: ${formatWeeks(est.weeksLo)} to ${formatWeeks(est.weeksHi)} weeks, ${formatINR(est.inrLo)} to ${formatINR(est.inrHi)}.`}
            </p>

            <div className="mt-6">
              <p className="hud text-muted">Timeline</p>
              <p className="display mt-2 text-6xl tabular-nums md:text-7xl" aria-hidden>
                <Tween value={est.weeksLo} format={(v) => formatWeeks(Math.round(v * 2) / 2)} />–<Tween value={est.weeksHi} format={(v) => formatWeeks(Math.round(v * 2) / 2)} />
                <span className="ml-3 align-baseline font-body text-xl font-normal normal-case tracking-normal text-muted">weeks</span>
              </p>
              <WeekRuler lo={est.weeksLo} hi={est.weeksHi} />
            </div>

            <div className="mt-8">
              <p className="hud text-muted">Budget</p>
              <p className="mt-2 text-3xl font-medium tabular-nums leading-tight md:text-4xl" aria-hidden>
                <Tween value={est.inrLo} format={(v) => formatINR(Math.round(v / 1000) * 1000)} />
                <span className="text-muted"> – </span>
                <Tween value={est.inrHi} format={(v) => formatINR(Math.round(v / 1000) * 1000)} />
              </p>
            </div>

            <p className="hud mt-6 text-muted">{COPY.note}</p>

            <div className="mt-8">
              <Pill onClick={() => prefillContact({ need: est.type.label, message: briefMessage(est) })}>Send this brief</Pill>
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}

/** A fieldset with a numbered HUD legend and a row of chips. */
function Group({ n, legend, hint, children }: { n: string; legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="block w-full border-t border-line pt-5">
        <span className="hud flex w-full items-baseline justify-between gap-4 text-muted">
          <span><span className="text-fg">{n}</span> / {legend}</span>
          {hint && <span className="normal-case tracking-normal opacity-80">{hint}</span>}
        </span>
      </legend>
      <div className="mt-4 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}

/**
 * Option chip built on a real (visually hidden) radio or checkbox, so arrow
 * keys, Space and screen readers work natively. The fill lives on an inner
 * layer so its colour fade doesn't fight the .spring press transform.
 */
function Chip({ kind, name, label, meta, checked, disabled, onChange }: {
  kind: 'radio' | 'checkbox'; name?: string; label: string; meta?: string; checked: boolean; disabled?: boolean; onChange: () => void
}) {
  return (
    <label className={`spring group relative inline-flex min-h-[48px] select-none items-center gap-3 rounded-full px-5 [html.has-cursor_&]:cursor-none ${disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'}`}>
      <input type={kind} name={name} checked={checked} disabled={disabled} onChange={onChange} className="peer sr-only" />
      <span aria-hidden className="absolute inset-0 rounded-full border border-line transition-[background-color,border-color] duration-[350ms] ease-expo group-hover:border-fg peer-checked:border-fg peer-checked:bg-fg peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
      {kind === 'checkbox' && (
        <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" className="relative transition-[transform,color] duration-[350ms] ease-expo peer-checked:rotate-45 peer-checked:text-bg">
          <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      )}
      <span className="relative transition-colors duration-[350ms] ease-expo peer-checked:text-bg">{label}</span>
      {meta && <span className="hud relative text-[11px] text-muted transition-colors duration-[350ms] ease-expo peer-checked:text-bg peer-checked:opacity-70">{meta}</span>}
    </label>
  )
}

/** Text that tweens from its previous value to the new one (expo.out, 0.6s). */
function Tween({ value, format }: { value: number; format: (v: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const cur = useRef({ v: value })
  const fmt = useRef(format)
  fmt.current = format
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reducedMotion()) { cur.current.v = value; el.textContent = fmt.current(value); return }
    const t = gsap.to(cur.current, {
      v: value, duration: 0.6, ease: 'expo.out', overwrite: true,
      onUpdate: () => { el.textContent = fmt.current(cur.current.v) },
    })
    return () => { t.kill() }
  }, [value])
  return <span ref={ref}>{format(value)}</span>
}

/**
 * Half-week ticks: solid up to the low end of the range, hatched for the
 * extra week of the high end, faint after. Gives the range a shape at a glance.
 */
function WeekRuler({ lo, hi }: { lo: number; hi: number }) {
  const total = Math.max(12, Math.ceil(hi * 2) + 2) // half-week cells
  return (
    <div className="mt-4 flex gap-[3px]" aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        const w = (i + 1) / 2
        const state = w <= lo ? 'on' : w <= hi ? 'range' : 'off'
        return (
          <span
            key={i}
            className={`h-6 flex-1 rounded-[2px] transition-[background-color,opacity] duration-[600ms] ease-expo ${state === 'on' ? 'bg-accent' : state === 'range' ? 'bg-accent opacity-40' : 'bg-line opacity-60'}`}
            style={{ transitionDelay: `${i * 18}ms` }}
          />
        )
      })}
    </div>
  )
}
