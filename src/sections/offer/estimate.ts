import { estimator } from '../../content'

/**
 * Pure estimate maths for the project estimator, kept apart from the UI so the
 * rules are easy to read and change. Weeks and prices come from `estimator` in
 * content.ts (prices are DRAFT there).
 */
export type Choices = { type: string; pages: string; features: string[]; content: string }

export const DEFAULT_CHOICES: Choices = { type: 'first', pages: '5', features: [], content: 'ready' }

type Opt = { id: string; label: string; weeks: number; inr: number }
const find = (list: Opt[], id: string) => list.find((o) => o.id === id) ?? list[0]

/** Rules between options: a landing page is one page; an online shop already includes the shop feature. */
export const pagesLocked = (c: Choices) => (c.type === 'landing' ? '1' : null)
export const featureIncluded = (c: Choices, id: string) => c.type === 'shop' && id === 'shop'

/** Apply the rules so the state is always consistent. */
export function normalise(c: Choices): Choices {
  return {
    ...c,
    pages: pagesLocked(c) ?? c.pages,
    features: c.features.filter((f) => !featureIncluded(c, f)),
  }
}

export type Estimate = {
  type: Opt; pages: Opt; features: Opt[]; content: Opt
  weeksLo: number; weeksHi: number // rounded up to half weeks; range is total to total + 1
  inrLo: number; inrHi: number // sum to sum × 1.25, rounded to the nearest ₹1,000
}

export function estimate(raw: Choices): Estimate {
  const c = normalise(raw)
  const type = find(estimator.types, c.type)
  const pages = find(estimator.pages, c.pages)
  const content = find(estimator.content, c.content)
  const features = estimator.features.filter((f) => c.features.includes(f.id))
  const parts = [type, pages, content, ...features]
  const weeks = parts.reduce((s, p) => s + p.weeks, 0)
  const inr = parts.reduce((s, p) => s + p.inr, 0)
  const weeksLo = Math.ceil(weeks * 2) / 2
  return {
    type, pages, features, content,
    weeksLo, weeksHi: weeksLo + 1,
    inrLo: Math.round(inr / 1000) * 1000,
    inrHi: Math.round((inr * 1.25) / 1000) * 1000,
  }
}

const inrFmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
/** Indian digit grouping, e.g. ₹1,25,000. */
export const formatINR = (n: number) => inrFmt.format(n)
/** 3 → "3", 2.5 → "2.5". */
export const formatWeeks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1))

/** "Up to 5" → "Up to 5 pages"; "1 page" stays as it is. */
export const pagesPhrase = (label: string) => (/page/i.test(label) ? label : `${label} pages`)

/** One-paragraph brief for the contact form. */
export function briefMessage(e: Estimate) {
  const feats = e.features.length ? e.features.map((f) => f.label.toLowerCase()).join(', ') : 'none'
  return `Brief: ${e.type.label}, ${pagesPhrase(e.pages.label).toLowerCase()}, features: ${feats}, content: ${e.content.label.toLowerCase()}. ` +
    `Estimate: ${formatWeeks(e.weeksLo)}–${formatWeeks(e.weeksHi)} weeks, ${formatINR(e.inrLo)}–${formatINR(e.inrHi)}.`
}
