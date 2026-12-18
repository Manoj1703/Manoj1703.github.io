import { useSyncExternalStore } from 'react'
import { scrollToTarget } from './motion'

/** Tiny global store: theme mode, sound, cursor label and a contact-form prefill. */
type State = {
  mode: 'blueprint' | 'paper'
  sound: boolean
  cursor: string // '' | 'VIEW' | 'DRAG' | 'PLAY' | 'GRAB'
  prefill: { need?: string; url?: string; message?: string } | null
  loaded: boolean // preloader finished
}

const initialMode = (typeof document !== 'undefined' && document.documentElement.dataset.mode === 'paper' ? 'paper' : 'blueprint') as State['mode']
let state: State = { mode: initialMode, sound: false, cursor: '', prefill: null, loaded: false }
const subs = new Set<() => void>()

export const getState = () => state
export function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  if (patch.mode) {
    document.documentElement.dataset.mode = patch.mode
    try { localStorage.setItem('mk-mode', patch.mode) } catch { /* storage unavailable */ }
  }
  subs.forEach((f) => f())
}
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => subs.delete(cb) },
    () => pick(state),
  )
}

/** Fill the contact form from another section, then scroll to it. */
export function prefillContact(p: NonNullable<State['prefill']>) {
  setState({ prefill: p })
  const el = document.getElementById('contact')
  if (el) scrollToTarget(el)
}
