import { useId, useState } from 'react'
import { sfx } from '../lib/sound'

/** Accordion rows (Noomo): thin arrow slides right on hover and turns 90° when open. */
export function Accordion({ items, className = '' }: { items: { t: string; d: string }[]; className?: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const id = useId()
  return (
    <div className={`border-t border-line ${className}`}>
      {items.map((it, i) => {
        const isOpen = open === i
        return (
          <div key={it.t} className="border-b border-line">
            <button
              type="button"
              className="acc-row flex w-full items-center justify-between gap-6 px-2 py-5 text-left text-lg"
              aria-expanded={isOpen}
              aria-controls={`${id}-${i}`}
              onClick={() => { sfx.click(); setOpen(isOpen ? null : i) }}
            >
              <span>{it.t}</span>
              <svg className="acc-arrow shrink-0" width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
                <path d="M2 11h18M14 5l6 6-6 6" stroke="currentColor" strokeWidth="0.7" />
              </svg>
            </button>
            <div
              id={`${id}-${i}`}
              role="region"
              className="grid transition-[grid-template-rows] duration-[600ms] ease-expo"
              style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
            >
              <div className="overflow-hidden">
                <p className="max-w-2xl px-2 pb-6 text-muted">{it.d}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
