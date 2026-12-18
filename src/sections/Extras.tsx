import { useEffect, useState } from 'react'
import { faq, site, testimonials, clients } from '../content'
import { setState, useStore } from '../lib/store'
import { syncHum } from '../lib/sound'
import { Accordion } from '../ui/Accordion'
import { Label, Reveal, Decode } from '../ui/Text'

/** "Sound: Off" toggle, bottom-left (Igloo). Never autoplays. */
export function SoundToggle() {
  const on = useStore((s) => s.sound)
  return (
    <button
      type="button"
      className="hud fixed bottom-4 left-[5vw] z-50 hidden h-11 md:flex items-center gap-2 text-white mix-blend-difference"
      aria-pressed={on}
      onClick={() => { setState({ sound: !on }); syncHum() }}
    >
      <span className="flex h-3 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <i key={i} className="w-[2px] bg-current" style={{ height: on ? `${4 + ((i * 5) % 9)}px` : '2px', transition: 'height .35s var(--ease)', animation: on ? `pulse ${0.6 + i * 0.15}s infinite` : undefined }} />
        ))}
      </span>
      Sound: {on ? 'On' : 'Off'}
    </button>
  )
}

/** Floating WhatsApp button, mobile only. */
export function WhatsAppFloat() {
  return (
    <a
      href={site.whatsapp}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="spring fixed bottom-4 right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg md:hidden"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.4.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3Z" /></svg>
    </a>
  )
}

/** Testimonials: hidden until real quotes are added to content.ts. */
export function Testimonials() {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (testimonials.length < 2) return
    const id = setInterval(() => setI((n) => (n + 1) % testimonials.length), 7000)
    return () => clearInterval(id)
  }, [])
  if (!testimonials.length) return null
  const t = testimonials[i]
  return (
    <section className="wrap relative border-t border-line py-32" aria-label="Testimonials">
      <Label>Kind words</Label>
      <Reveal key={i} by="words" as="blockquote" className="display mt-10 max-w-6xl text-[6vw] md:text-[4.2vw]">“{t.quote}”</Reveal>
      <Decode key={`m${i}`} className="mt-8 block text-muted" text={`${t.name} / ${t.role} / ${t.company}`} />
      {clients.length > 0 && (
        <div className="mt-20 overflow-hidden border-y border-line py-6">
          <div className="hud flex w-max gap-16 text-2xl text-muted" style={{ animation: 'marquee 40s linear infinite' }}>
            {[...clients, ...clients].map((c, k) => <span key={k}>{c}</span>)}
          </div>
        </div>
      )}
    </section>
  )
}

export function FAQ() {
  return (
    <section id="faq" className="wrap relative grid gap-10 border-t border-line py-28 md:grid-cols-12">
      <div className="md:col-span-4">
        <Label>Questions</Label>
        <Reveal as="h2" by="words" className="display mt-6 text-[12vw] md:text-[5vw]">Good to know</Reveal>
      </div>
      <Accordion className="md:col-span-8" items={faq.map((f) => ({ t: f.q, d: f.a }))} />
    </section>
  )
}
