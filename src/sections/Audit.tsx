import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ScrollTrigger, gsap, reducedMotion } from '../lib/motion'
import { useIso } from '../lib/hooks'
import { prefillContact, useStore } from '../lib/store'
import { sfx } from '../lib/sound'
import { MaskButton, Pill } from '../ui/Buttons'
import { Crosses, Label, Reveal } from '../ui/Text'
import { AuditError, CATEGORIES, normaliseUrl, runAudit, type AuditErrorKind, type AuditResult } from './offer/audit'
import { Gauge } from './offer/Gauge'

type Phase =
  | { s: 'idle' }
  | { s: 'running'; url: string }
  | { s: 'done'; url: string; result: AuditResult }
  | { s: 'error'; url: string; kind: AuditErrorKind }

// Section copy. (Could move to content.ts alongside the rest of the site copy.)
const COPY = {
  title: 'How does your site score?',
  intro: 'Paste your address and get a free Lighthouse report on mobile, the same test Google uses. It takes about 20 seconds, and the results are real.',
  field: 'Paste your current website',
  placeholder: 'yourbusiness.com',
  run: 'Run the check',
  invalid: 'That doesn’t look like a website address. Try something like yourbusiness.com.',
}

const ERRORS: Record<AuditErrorKind, string> = {
  blocked: 'The live check can’t run in this preview. It works on the published site.',
  network: 'Couldn’t reach Google’s checker from your browser. An ad blocker or a patchy connection can cause this.',
  timeout: 'The check took too long. Big or slow sites sometimes time out, so try again in a minute.',
  unreachable: 'Google couldn’t load that address. Check it’s spelled right and that the site is live.',
  busy: 'Google’s checker is busy right now. Try again in a minute.',
  invalid: 'That address didn’t work. Try something like yourbusiness.com.',
  unknown: 'Something went wrong running the check. Try again in a minute.',
}

// What Lighthouse is doing, roughly in order, revealed by elapsed seconds.
const LOG: [number, string][] = [
  [0, 'Resolving {host}'],
  [1.5, 'Starting headless Chrome on Google’s servers'],
  [3.5, 'Emulating a mid-range phone on slow 4G'],
  [6, 'Loading the page and recording a trace'],
  [10, 'Measuring LCP, CLS and blocking time'],
  [14, 'Auditing accessibility and best practices'],
  [18, 'Checking SEO basics'],
  [22, 'Scoring and writing the report'],
  [34, 'Still working. Some sites take a little longer'],
]

// Tailwind preflight makes the MaskButton arrow (svg) display:block, which drops it onto its own
// line; lay the label row out inline-flex until the shared .mask-btn style handles it.
const MASK_FIX = 'whitespace-nowrap [&>span:first-child]:inline-flex [&>span:first-child]:items-center [&>span:first-child]:gap-[0.6em]'

const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return u } }

/** 07 / Check your site: a live PageSpeed Insights audit that turns into a lead. */
export function Audit() {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [phase, setPhase] = useState<Phase>({ s: 'idle' })
  const abort = useRef<AbortController | null>(null)
  const mode = useStore((s) => s.mode)
  const uid = useId()

  useEffect(() => () => abort.current?.abort(), [])
  // Results change the page height; let pinned sections below re-measure.
  useEffect(() => { const t = setTimeout(() => ScrollTrigger.refresh(), 50); return () => clearTimeout(t) }, [phase.s])

  const start = async (e?: FormEvent) => {
    e?.preventDefault()
    const url = normaliseUrl(value)
    if (!url) { setInvalid(true); sfx.hit(); return }
    setInvalid(false)
    setValue(url)
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setPhase({ s: 'running', url })
    try {
      const result = await runAudit(url, ctrl.signal)
      if (ctrl.signal.aborted) return
      sfx.snap()
      setPhase({ s: 'done', url, result })
    } catch (err) {
      if (ctrl.signal.aborted) return
      setPhase({ s: 'error', url, kind: err instanceof AuditError ? err.kind : 'unknown' })
    }
  }
  const cancel = () => { abort.current?.abort(); setPhase({ s: 'idle' }) }

  const errId = `${uid}-err`
  const running = phase.s === 'running'

  return (
    <section
      id="audit"
      className="wrap relative border-t border-line py-24 md:py-32"
      style={{ '--amber': mode === 'paper' ? '#A35F00' : '#FFB020' } as React.CSSProperties}
    >
      <Crosses inset={16} />
      <Label>Check your site</Label>
      <Reveal as="h2" by="words" className="display mt-6 text-[13vw] md:text-[9vw]">{COPY.title}</Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:gap-6">
        <Reveal as="p" className="max-w-md text-muted lg:col-span-4">{COPY.intro}</Reveal>

        <form onSubmit={start} noValidate className="lg:col-span-7 lg:col-start-6" aria-busy={running}>
          <label htmlFor={`${uid}-url`} className="hud text-muted">{COPY.field}</label>
          <div className="mt-3 flex flex-col gap-4 border-b border-line pb-4 transition-colors duration-[350ms] focus-within:border-fg sm:flex-row sm:items-center">
            <input
              id={`${uid}-url`}
              type="text"
              inputMode="url"
              autoComplete="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={COPY.placeholder}
              value={value}
              disabled={running}
              onChange={(e) => { setValue(e.target.value); if (invalid) setInvalid(false) }}
              aria-invalid={invalid}
              aria-describedby={invalid ? errId : undefined}
              className="min-h-[56px] w-full flex-1 bg-transparent text-2xl outline-none placeholder:text-muted placeholder:opacity-60 focus-visible:outline-none disabled:opacity-60 md:text-4xl"
            />
            <Pill type="submit" disabled={running} className="shrink-0 self-start sm:self-auto">{running ? 'Checking…' : COPY.run}</Pill>
          </div>
          <p id={errId} role="alert" className="hud mt-3 min-h-[1.5em] text-warm">{invalid ? COPY.invalid : ''}</p>
        </form>
      </div>

      {/* Short status for screen readers; the panels themselves are not live regions. */}
      <p className="sr-only" aria-live="polite">
        {phase.s === 'running' ? 'Running the check. This takes about 20 seconds.'
          : phase.s === 'done' ? `Check finished. ${CATEGORIES.map((c) => `${c.label} ${phase.result.scores[c.id] ?? 'not scored'}`).join(', ')}.`
          : phase.s === 'error' ? ERRORS[phase.kind] : ''}
      </p>
      <div className="mt-8">
        {phase.s === 'running' && <Running url={phase.url} onCancel={cancel} />}
        {phase.s === 'done' && <Results url={phase.url} result={phase.result} onReset={() => { setPhase({ s: 'idle' }); setValue('') }} />}
        {phase.s === 'error' && <Failure url={phase.url} kind={phase.kind} onRetry={() => start()} />}
      </div>
    </section>
  )
}

/** Card shell shared by the three result states. */
function Panel({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useIso(() => {
    if (!ref.current || reducedMotion()) return
    const t = gsap.fromTo(ref.current, { clipPath: 'inset(0 0 100% 0 round 24px)', y: 24 }, { clipPath: 'inset(0 0 0% 0 round 24px)', y: 0, duration: 0.6, ease: 'expo.out' })
    return () => { t.kill() }
  }, [])
  return (
    <div ref={ref} className="relative rounded-[24px] border border-line bg-card p-6 md:p-10">
      <Crosses inset={12} />
      {children}
    </div>
  )
}

/** Progress: elapsed timer, a progress bar that eases toward ~95%, and HUD log lines. */
function Running({ url, onCancel }: { url: string; onCancel: () => void }) {
  const [t, setT] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    const id = setInterval(() => setT((performance.now() - t0) / 1000), 200)
    return () => clearInterval(id)
  }, [])
  const host = hostOf(url)
  const lines = LOG.filter(([at]) => t >= at)
  // Asymptotic estimate: ~63% at 12s, ~86% at 24s; never claims to be done.
  const pct = 95 * (1 - Math.exp(-t / 12))

  return (
    <Panel>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <p className="text-xl md:text-2xl">
          <span className="pulse mr-3 inline-block h-2.5 w-2.5 rounded-full bg-signal align-middle" aria-hidden />
          Running Lighthouse on mobile… this takes ~20s
        </p>
        <span className="hud tabular-nums text-muted" aria-hidden>{t.toFixed(1).padStart(4, '0')}s</span>
      </div>
      <div className="mt-6 h-px w-full bg-line" aria-hidden>
        <div className="h-px bg-signal transition-[width] duration-200 ease-linear" style={{ width: `${pct}%` }} />
      </div>
      <ol className="hud mt-6 space-y-2 text-muted" aria-hidden>
        {lines.map(([at, l], i) => (
          <li key={at} className={`flex gap-4 ${i === lines.length - 1 ? 'text-signal' : ''}`} style={{ animation: 'auditLine 0.5s cubic-bezier(0.16,1,0.3,1) both' }}>
            <span className="tabular-nums opacity-60">[{String(Math.floor(at)).padStart(2, '0')}s]</span>
            <span>&gt; {l.replace('{host}', host)}{i === lines.length - 1 && <span className="ml-1 inline-block animate-pulse">▍</span>}</span>
          </li>
        ))}
      </ol>
      <style>{'@keyframes auditLine{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'}</style>
      <div className="mt-8">
        <MaskButton className={MASK_FIX} onClick={onCancel}>Cancel</MaskButton>
      </div>
    </Panel>
  )
}

/** Four gauges, the three biggest problems, and the lead CTA. */
function Results({ url, result, onReset }: { url: string; result: AuditResult; onReset: () => void }) {
  const host = hostOf(result.url || url)
  const scoreLine = CATEGORIES
    .filter((c) => result.scores[c.id] !== null)
    .map((c) => `${c.label} ${result.scores[c.id]}`)
  const message =
    `My site scored ${scoreLine.length > 1 ? `${scoreLine.slice(0, -1).join(', ')} and ${scoreLine.at(-1)}` : scoreLine.join('')} on mobile (Lighthouse).` +
    (result.problems.length ? ` Biggest problems: ${result.problems.map((p, i) => `${i + 1}) ${p.text}`).join(' ')}` : '')

  return (
    <Panel>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="hud text-muted">Mobile report · <span className="text-fg">{host}</span></p>
        <p className="hud text-muted">Lighthouse via Google PageSpeed Insights · {new Date(result.fetchedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
        {CATEGORIES.map((c, i) => <Gauge key={c.id} label={c.label} value={result.scores[c.id]} delay={i * 0.12} />)}
      </div>

      <div className="mt-14 grid gap-8 lg:grid-cols-12">
        <h3 className="hud text-muted lg:col-span-3">{result.problems.length ? 'The three biggest problems' : 'Problems found'}</h3>
        <div className="lg:col-span-9">
          {result.problems.length ? (
            <ol className="border-t border-line">
              {result.problems.map((p, i) => (
                <li key={p.id} className="grid grid-cols-[3rem_1fr] gap-x-4 border-b border-line py-5 md:grid-cols-[4rem_1fr]">
                  <span className="display text-3xl text-warm md:text-4xl" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <p className="text-lg md:text-xl">{p.text}</p>
                    <p className="hud mt-2 text-muted">
                      {CATEGORIES.find((c) => c.id === p.category)?.label}{p.detail ? ` · ${p.detail}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xl">No big problems found. Your site is in good shape, so the next step is making it work harder for you.</p>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Pill onClick={() => prefillContact({ need: 'Upgrade', url: result.url || url, message })}>Fix these with me</Pill>
            <MaskButton className={MASK_FIX} onClick={onReset}>Check another site</MaskButton>
          </div>
        </div>
      </div>
    </Panel>
  )
}

/** Friendly failure with a human fallback. Never shows a guessed score. */
function Failure({ url, kind, onRetry }: { url: string; kind: AuditErrorKind; onRetry: () => void }) {
  return (
    <Panel>
      <p className="hud text-warm">Check didn’t run</p>
      <p className="mt-4 max-w-3xl text-2xl leading-snug md:text-3xl">{ERRORS[kind]}</p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Pill onClick={() => prefillContact({ need: 'Upgrade', url, message: `Could you run a site check on ${url} and tell me what to fix first?` })}>
          Send me your URL and I’ll run it for you
        </Pill>
        {kind !== 'blocked' && <MaskButton className={MASK_FIX} onClick={onRetry}>Try again</MaskButton>}
      </div>
    </Panel>
  )
}
