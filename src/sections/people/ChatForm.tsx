import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { site } from '../../content'
import { gsap, reducedMotion } from '../../lib/motion'
import { setState, useStore } from '../../lib/store'
import { sfx } from '../../lib/sound'
import { useIso } from '../../lib/hooks'
import { Magnetic, MaskButton, Pill } from '../../ui/Buttons'
import { copyText, toast } from './toast'

/* ------------------------------------------------------------------ */
/* Conversation model                                                  */
/* ------------------------------------------------------------------ */

const NEEDS = [
  { v: 'Launch', d: 'First website' },
  { v: 'Upgrade', d: 'Redesign an old site' },
  { v: 'Care', d: 'Monthly support' },
  { v: 'Not sure', d: 'Let’s talk it through' },
]
const BUDGETS = ['Under ₹15k', '₹15–30k', '₹30–60k', '₹60k+', 'Not sure']

const ORDER = ['name', 'need', 'url', 'budget', 'message', 'email'] as const
type Field = (typeof ORDER)[number]
type Phase = Field | 'summary' | 'sending' | 'sent' | 'manual'

/** Everything the chat needs, as one plain serialisable object (also used for hot snapshots). */
export type ChatState = {
  phase: Phase
  name: string
  need: string
  url: string
  budget: string
  message: string
  email: string
  done: Partial<Record<Field, boolean>>
  note: string // Manoj's bubble about pre-filled answers, if any
  manual: '' | 'nobackend' | 'failed'
}

const EMPTY: ChatState = { phase: 'name', name: '', need: '', url: '', budget: '', message: '', email: '', done: {}, note: '', manual: '' }

const FIELD_NAMES: Record<Field, string> = { name: 'name', need: 'what you need', url: 'website', budget: 'budget', message: 'message', email: 'email' }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const firstName = (n: string) => n.trim().split(/\s+/)[0] || 'there'
const nextPhase = (done: ChatState['done']): Phase => ORDER.find((f) => !done[f]) ?? 'summary'

function question(f: Field, s: ChatState) {
  switch (f) {
    case 'name': return 'Hi, I’m Manoj. What’s your name?'
    case 'need': return `Nice to meet you, ${firstName(s.name)}. What do you need?`
    case 'url': return s.need === 'Launch'
      ? 'Do you have a website or social page already? Paste the link, or skip this one.'
      : 'What’s your current website? This one is optional.'
    case 'budget': return 'Roughly what budget do you have in mind? A range is fine.'
    case 'message': return 'Tell me a little about the project. What should the site do for you?'
    case 'email': return 'Last one: which email should I reply to?'
  }
}

function answer(f: Field, s: ChatState) {
  if (f === 'url') return s.url.trim() || 'Skip for now'
  return s[f].trim()
}

/** Map whatever another section sent ("Redesign", "upgrade", …) onto one of the four needs. */
function normaliseNeed(raw?: string) {
  if (!raw) return ''
  const r = raw.toLowerCase()
  if (/launch|first|new|landing|shop/.test(r)) return 'Launch'
  if (/upgrade|redesign|rebuild|fix|audit|slow/.test(r)) return 'Upgrade'
  if (/care|support|maint/.test(r)) return 'Care'
  return 'Not sure'
}

/** The plain-text message used for mailto, WhatsApp and copy. */
export function compose(s: ChatState) {
  return [
    'Hi Manoj,',
    '',
    s.message.trim(),
    '',
    `Name: ${s.name.trim()}`,
    `Need: ${s.need}`,
    `Current site: ${s.url.trim() || '—'}`,
    `Budget: ${s.budget}`,
    `Reply to: ${s.email.trim()}`,
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* Hot snapshot (claude.ai artifact preview keeps state across edits)  */
/* ------------------------------------------------------------------ */

type Hot = { snapshot?: (fn: () => unknown) => void; ready?: unknown }
const getHot = () => (typeof window === 'undefined' ? undefined : (window as unknown as { claude?: { hot?: Hot } }).claude?.hot)

function asChatState(v: unknown): ChatState | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  if (o.snapshot && typeof o.snapshot === 'object') return asChatState(o.snapshot)
  if (typeof o.phase !== 'string' || typeof o.name !== 'string') return null
  const s = { ...EMPTY, ...(o as Partial<ChatState>) }
  if (s.phase === 'sending') s.phase = 'summary' // never resume half-sent
  return s
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function ChatForm() {
  const [s, setS] = useState<ChatState>(EMPTY)
  const [typing, setTyping] = useState(false)
  const [error, setError] = useState('')
  const live = useRef(s) // plain object the hot snapshot reads
  live.current = s
  const acted = useRef(false) // only animate / move focus after the visitor interacts
  const inputArea = useRef<HTMLDivElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const prefill = useStore((st) => st.prefill)
  const uid = useId()

  // Register the snapshot and restore from one if the host has it.
  useEffect(() => {
    const hot = getHot()
    if (!hot) return
    try {
      hot.snapshot?.(() => live.current)
      const apply = (v: unknown) => { const r = asChatState(v); if (r) setS(r) }
      const r = hot.ready
      if (r && typeof (r as Promise<unknown>).then === 'function') {
        (r as Promise<unknown>).then(apply, () => {})
      } else if (typeof r === 'function') {
        const out = (r as (cb: (v: unknown) => void) => unknown)(apply)
        if (out && typeof (out as Promise<unknown>).then === 'function') (out as Promise<unknown>).then(apply, () => {})
        else apply(out)
      }
    } catch { /* host API differs: ignore */ }
  }, [])

  // Consume a prefill from the audit / estimator / services, then clear it.
  useEffect(() => {
    if (!prefill) return
    setS((prev) => {
      const next: ChatState = { ...prev, done: { ...prev.done } }
      const parts: string[] = []
      const need = normaliseNeed(prefill.need)
      if (need) { next.need = need; parts.push(`“${need}”`) }
      if (prefill.url) { next.url = prefill.url; parts.push('your website') }
      if (prefill.message) { next.message = prefill.message; parts.push('your notes') }
      if (prev.phase === 'sent' || prev.phase === 'manual') {
        // A new brief after sending: keep name and email, ask the rest again.
        next.done = { name: prev.done.name, email: prev.done.email }
        next.budget = ''
        next.manual = ''
        next.phase = nextPhase(next.done)
      }
      const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
      next.note = list ? `I’ve carried over what you picked: ${list}. Check each step and change anything you like.` : prev.note
      return next
    })
    setState({ prefill: null })
  }, [prefill])

  // After each visitor step: a short "typing…" beat, then focus the new input.
  useEffect(() => {
    if (!acted.current) return
    if (reducedMotion()) { focusInput(); return }
    setTyping(true)
    const id = setTimeout(() => { setTyping(false); requestAnimationFrame(focusInput) }, 520)
    return () => clearTimeout(id)
  }, [s.phase])

  // Keep the newest bubble in view inside the chat log (never scrolls the page).
  useEffect(() => {
    const el = logRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: acted.current && !reducedMotion() ? 'smooth' : 'auto' })
  }, [s.phase, s.note, typing])

  function focusInput() {
    inputArea.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
  }

  const patch = (p: Partial<ChatState>) => setS((prev) => ({ ...prev, ...p }))

  /** Mark a field answered and move to the next unanswered step (or the summary). */
  function commit(f: Field, value?: string) {
    acted.current = true
    setError('')
    sfx.click()
    setS((prev) => {
      const done = { ...prev.done, [f]: true }
      return { ...prev, ...(value !== undefined ? { [f]: value } : {}), done, phase: nextPhase(done) }
    })
  }

  function submitStep(e: FormEvent) {
    e.preventDefault()
    const f = s.phase as Field
    if (f === 'name' && !s.name.trim()) return setError('Please tell me your name.')
    if (f === 'message' && !s.message.trim()) return setError('A sentence or two is plenty.')
    if (f === 'email' && !EMAIL_RE.test(s.email.trim())) return setError('That email doesn’t look right. Could you check it?')
    commit(f)
  }

  function edit(f: Field) {
    acted.current = true
    setError('')
    patch({ phase: f })
  }

  async function send() {
    acted.current = true
    sfx.snap()
    const id = import.meta.env.VITE_FORMSPREE_ID as string | undefined
    if (!id) { patch({ phase: 'manual', manual: 'nobackend' }); return }
    patch({ phase: 'sending' })
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 12000)
    try {
      const res = await fetch(`https://formspree.io/f/${encodeURIComponent(id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: s.name.trim(), email: s.email.trim(), need: s.need, website: s.url.trim(),
          budget: s.budget, message: s.message.trim(),
          _replyto: s.email.trim(), _subject: `Project enquiry: ${s.need} from ${s.name.trim()}`,
        }),
        signal: ctrl.signal,
      })
      patch(res.ok ? { phase: 'sent', manual: '' } : { phase: 'manual', manual: 'failed' })
    } catch {
      patch({ phase: 'manual', manual: 'failed' }) // blocked (sandboxed preview), offline or timed out
    } finally {
      clearTimeout(timer)
    }
  }

  function restart() {
    acted.current = true
    setError('')
    setS({ ...EMPTY, name: s.name, email: s.email, done: { name: !!s.done.name } , phase: s.done.name ? 'need' : 'name' })
  }

  // Which steps are already in the transcript: everything before the current step.
  const cur = ORDER.indexOf(s.phase as Field)
  const shown = ORDER.filter((f, i) => s.done[f] && (cur === -1 || i < cur))
  const isField = cur !== -1
  const anim = acted.current

  return (
    <div className="relative rounded-[24px] border border-line bg-[color:color-mix(in_srgb,var(--card)_70%,transparent)] p-4 backdrop-blur-sm sm:p-6 md:p-8">
      <ChatHeader />

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation with Manoj"
        tabIndex={0}
        data-lenis-prevent
        className="chat-log -mx-2 mt-4 flex max-h-[min(460px,55vh)] flex-col gap-3 overflow-y-auto overscroll-contain px-2 py-2"
        style={{ scrollbarWidth: 'thin', maskImage: 'linear-gradient(to bottom, transparent 0, #000 18px)' }}
      >
        {s.note && <Bubble from="manoj" anim={anim} tag="Carried over">{s.note}</Bubble>}
        {shown.map((f) => (
          <div key={f} className="flex flex-col gap-3">
            <Bubble from="manoj" anim={false}>{question(f, s)}</Bubble>
            <Bubble from="you" anim={anim} onEdit={s.phase === 'sending' ? undefined : () => edit(f)} editLabel={`Edit ${FIELD_NAMES[f]}`}>{answer(f, s)}</Bubble>
          </div>
        ))}

        {typing ? (
          <Typing />
        ) : (
          <>
            {isField && <Bubble key={s.phase} from="manoj" anim={anim}>{question(s.phase as Field, s)}</Bubble>}
            {s.phase === 'summary' && <Bubble key="sum" from="manoj" anim={anim}>Here’s your brief, {firstName(s.name)}. Ready when you are.</Bubble>}
            {s.phase === 'sending' && <Typing label="Sending…" />}
            {s.phase === 'sent' && (
              <Bubble key="sent" from="manoj" anim={anim}>
                Thanks, {firstName(s.name)}! Your message reached my inbox. I’ll reply to {s.email.trim()}.
              </Bubble>
            )}
            {s.phase === 'manual' && (
              <Bubble key="manual" from="manoj" anim={anim}>
                {s.manual === 'failed'
                  ? 'I couldn’t send it from this page, so nothing has gone out yet. Your message is written below: pick whichever way is easiest to send it.'
                  : 'Your message is ready. Pick whichever way is easiest to send it to me.'}
              </Bubble>
            )}
          </>
        )}
      </div>

      {/* Input for the current step */}
      <div ref={inputArea} className={`mt-6 transition-opacity duration-[350ms] ${typing ? 'pointer-events-none opacity-0' : 'opacity-100'}`} aria-hidden={typing}>
        {isField && (
          <form onSubmit={submitStep} noValidate className="flex flex-col gap-3">
            {s.phase === 'name' && (
              <TextStep id={`${uid}-name`} label="Your name" value={s.name} onChange={(v) => patch({ name: v })} autoComplete="name" placeholder="e.g. Priya Sharma" />
            )}
            {s.phase === 'need' && (
              <Chips label="What you need" options={NEEDS.map((n) => ({ v: n.v, d: n.d }))} value={s.need} onPick={(v) => commit('need', v)} />
            )}
            {s.phase === 'url' && (
              <TextStep id={`${uid}-url`} label="Current website (optional)" value={s.url} onChange={(v) => patch({ url: v })} autoComplete="url" inputMode="url" placeholder="yourbusiness.com"
                extra={<button type="button" className="spring hud h-12 shrink-0 rounded-full border border-line px-4 hover:border-fg" onClick={() => commit('url', '')}>Skip</button>} />
            )}
            {s.phase === 'budget' && (
              <Chips label="Budget range" options={BUDGETS.map((v) => ({ v }))} value={s.budget} onPick={(v) => commit('budget', v)} />
            )}
            {s.phase === 'message' && (
              <div>
                <label htmlFor={`${uid}-msg`} className="hud mb-2 block text-muted">Your message</label>
                <div className="flex items-end gap-2 rounded-[20px] border border-line bg-[color:color-mix(in_srgb,var(--bg)_60%,transparent)] p-2 focus-within:border-accent">
                  <textarea
                    id={`${uid}-msg`}
                    data-autofocus
                    rows={3}
                    value={s.message}
                    onChange={(e) => patch({ message: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }}
                    placeholder="What do you sell, who is it for, and what should the site do?"
                    aria-invalid={!!error}
                    aria-describedby={`${uid}-hint`}
                    className="min-h-[96px] w-full resize-y bg-transparent px-3 py-2 text-[17px] leading-snug text-fg outline-none placeholder:text-muted"
                  />
                  <NextBtn />
                </div>
                <p id={`${uid}-hint`} className="hud mt-2 text-[11px] text-muted">Enter to send · Shift + Enter for a new line</p>
              </div>
            )}
            {s.phase === 'email' && (
              <TextStep id={`${uid}-email`} label="Email to reply to" type="email" value={s.email} onChange={(v) => patch({ email: v })} autoComplete="email" inputMode="email" placeholder="you@business.com" invalid={!!error} />
            )}
            {(s.phase === 'need' || s.phase === 'budget') && (s.phase === 'need' ? s.need : s.budget) && (
              <p className="hud text-[11px] text-muted">Pre-selected. Pick it again or choose another.</p>
            )}
            <p role="alert" className="hud min-h-[1em] text-[11px] text-warm">{error}</p>
          </form>
        )}

        {(s.phase === 'summary' || s.phase === 'sending') && (
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <Summary s={s} />
            <div className="flex flex-col items-center gap-3 justify-self-center">
              <Magnetic>
                <button
                  type="button"
                  data-autofocus
                  onClick={send}
                  disabled={s.phase === 'sending'}
                  className="spring grid h-36 w-36 place-items-center rounded-full bg-accent focus-visible:rounded-full text-white shadow-[0_20px_60px_-20px_var(--accent)] disabled:opacity-60 md:h-40 md:w-40"
                >
                  <span data-mag-label className="display text-[28px]">{s.phase === 'sending' ? '···' : 'Send'}</span>
                </button>
              </Magnetic>
              <button type="button" className="hud uline text-muted" onClick={restart}>Start over</button>
            </div>
          </div>
        )}

        {s.phase === 'sent' && (
          <button type="button" data-autofocus className="spring hud h-11 rounded-full border border-line px-4 hover:border-fg" onClick={restart}>Send another message</button>
        )}

        {s.phase === 'manual' && <ManualSend s={s} onRestart={restart} />}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function ChatHeader() {
  return (
    <div className="flex items-center gap-3 border-b border-line pb-4">
      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-accent" aria-hidden>
        <img src="./img/manoj-sm.webp" alt="" width={385} height={490} loading="lazy" className="h-full w-full object-cover" style={{ objectPosition: '55% 48%', transform: 'scale(2.6)', transformOrigin: '55% 47%' }} />
      </span>
      <div className="leading-tight">
        <p className="font-medium">{site.name}</p>
        <p className="hud text-[11px] text-muted">{site.role}</p>
      </div>
      <span className="hud ml-auto flex items-center gap-2 text-[11px] text-muted"><span className="pulse h-2 w-2 rounded-full bg-signal" aria-hidden />Chat</span>
    </div>
  )
}

function Bubble({ from, children, anim, onEdit, editLabel, tag }: {
  from: 'manoj' | 'you'; children: ReactNode; anim: boolean; onEdit?: () => void; editLabel?: string; tag?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useIso(() => {
    if (!anim || reducedMotion() || !ref.current) return
    const t = gsap.from(ref.current, { y: 14, scale: 0.94, opacity: 0, duration: 0.6, ease: 'expo.out' })
    return () => { t.kill() }
  }, [])
  const me = from === 'manoj'
  return (
    <div className={`flex ${me ? 'justify-start' : 'justify-end'}`}>
      <div
        ref={ref}
        style={{ transformOrigin: me ? '0% 100%' : '100% 100%' }}
        className={`group relative max-w-[88%] whitespace-pre-wrap break-words rounded-[20px] px-4 py-3 text-[17px] leading-snug sm:max-w-[78%] ${
          me ? 'rounded-bl-md border border-line bg-[color:color-mix(in_srgb,var(--bg)_70%,transparent)] text-fg' : 'rounded-br-md bg-accent text-white'
        }`}
      >
        <span className="sr-only">{me ? 'Manoj: ' : 'You: '}</span>
        {tag && <span className="hud mb-1 block text-[10px] text-signal">{tag}</span>}
        {children}
        {onEdit && (
          <button type="button" onClick={onEdit} aria-label={editLabel} className="hud absolute -left-12 bottom-1 h-8 rounded-full px-2 text-[10px] text-muted opacity-100 transition-opacity hover:text-fg sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100">
            Edit
          </button>
        )}
      </div>
    </div>
  )
}

function Typing({ label = 'Manoj is typing…' }: { label?: string }) {
  return (
    <div className="flex justify-start" aria-label={label} role="status">
      <div className="flex h-11 items-center gap-1.5 rounded-[20px] rounded-bl-md border border-line bg-[color:color-mix(in_srgb,var(--bg)_70%,transparent)] px-4">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full bg-muted" style={{ animation: `chat-dot 1s ${i * 0.15}s infinite ease-in-out` }} />
        ))}
        <style>{'@keyframes chat-dot{0%,80%,100%{transform:translateY(0);opacity:.4}40%{transform:translateY(-4px);opacity:1}}'}</style>
      </div>
    </div>
  )
}

function NextBtn() {
  return (
    <button type="submit" aria-label="Next" className="spring grid h-12 w-12 shrink-0 place-items-center rounded-full bg-fg text-bg hover:bg-accent hover:text-white">
      <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden><path d="M1 7h12M8 2l5 5-5 5" stroke="currentColor" strokeWidth="1.6" /></svg>
    </button>
  )
}

function TextStep({ id, label, value, onChange, type = 'text', autoComplete, inputMode, placeholder, extra, invalid }: {
  id: string; label: string; value: string; onChange: (v: string) => void; type?: string; autoComplete?: string
  inputMode?: 'text' | 'url' | 'email'; placeholder?: string; extra?: ReactNode; invalid?: boolean
}) {
  return (
    <div>
      <label htmlFor={id} className="hud mb-2 block text-muted">{label}</label>
      <div className="flex items-center gap-2 rounded-full border border-line bg-[color:color-mix(in_srgb,var(--bg)_60%,transparent)] p-1.5 pl-5 focus-within:border-accent">
        <input
          id={id}
          data-autofocus
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          className="h-12 w-full bg-transparent text-[17px] text-fg outline-none placeholder:text-muted"
        />
        {extra}
        <NextBtn />
      </div>
    </div>
  )
}

function Chips({ label, options, value, onPick }: { label: string; options: { v: string; d?: string }[]; value: string; onPick: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="hud mb-3 text-muted">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o, i) => {
          const on = value === o.v
          return (
            <button
              key={o.v}
              type="button"
              data-autofocus={on || (!value && i === 0) ? true : undefined}
              aria-pressed={on}
              onClick={() => onPick(o.v)}
              className={`spring flex min-h-[48px] flex-col items-start justify-center rounded-full border px-5 py-2 text-left transition-colors duration-[350ms] ${
                on ? 'border-accent bg-accent text-white' : 'border-line bg-[color:color-mix(in_srgb,var(--bg)_60%,transparent)] hover:border-fg'
              }`}
            >
              <span className="text-[16px] font-medium leading-tight">{o.v}</span>
              {o.d && <span className={`hud text-[10px] ${on ? 'text-white/80' : 'text-muted'}`}>{o.d}</span>}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

function Summary({ s }: { s: ChatState }) {
  const rows: [string, string][] = [
    ['Name', s.name.trim()], ['Need', s.need], ['Website', s.url.trim() || '—'],
    ['Budget', s.budget], ['Email', s.email.trim()], ['Message', s.message.trim()],
  ]
  return (
    <dl className="divide-y divide-line rounded-[18px] border border-line bg-[color:color-mix(in_srgb,var(--bg)_50%,transparent)]">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[88px_1fr] gap-3 px-4 py-2.5">
          <dt className="hud pt-[3px] text-[11px] text-muted">{k}</dt>
          <dd className="line-clamp-3 whitespace-pre-wrap break-words text-[15px]">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** No backend (or it failed): show the composed message and three honest ways to send it. */
function ManualSend({ s, onRestart }: { s: ChatState; onRestart: () => void }) {
  const body = compose(s)
  const subject = `Project enquiry: ${s.need} from ${s.name.trim()}`
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  const wa = `${site.whatsapp}?text=${encodeURIComponent(body)}`
  const copy = async () => {
    const ok = await copyText(body)
    toast(ok ? 'Message copied' : 'Couldn’t copy. Select the text instead')
  }
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="hud mb-2 text-muted" id="composed-label">Your message</p>
        <pre aria-labelledby="composed-label" tabIndex={0} className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-[18px] border border-line bg-[color:color-mix(in_srgb,var(--bg)_60%,transparent)] p-4 font-body text-[15px] leading-relaxed" data-lenis-prevent>
          {body}
        </pre>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Pill href={mailto} external className="whitespace-nowrap">Email it to Manoj</Pill>
        <MaskButton href={wa} external className="whitespace-nowrap">Send on WhatsApp</MaskButton>
        <MaskButton onClick={copy} className="whitespace-nowrap">Copy message</MaskButton>
      </div>
      <button type="button" className="hud uline self-start text-muted" onClick={onRestart}>Start over</button>
    </div>
  )
}
