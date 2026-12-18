import { getState } from './store'

/** Synthesised UI sounds. Nothing plays until the visitor turns sound on. */
let ctx: AudioContext | null = null
let hum: { osc: OscillatorNode; gain: GainNode } | null = null

function ac() {
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  return ctx
}

function blip(freq: number, dur: number, type: OscillatorType, vol: number) {
  if (!getState().sound) return
  try {
    const c = ac()
    const o = c.createOscillator()
    const g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, c.currentTime)
    o.frequency.exponentialRampToValueAtTime(freq * 0.5, c.currentTime + dur)
    g.gain.setValueAtTime(vol, c.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur)
    o.connect(g).connect(c.destination)
    o.start()
    o.stop(c.currentTime + dur)
  } catch { /* audio refused */ }
}

export const sfx = {
  click: () => blip(1800, 0.04, 'square', 0.06),
  snap: () => blip(420, 0.12, 'triangle', 0.12),
  jump: () => blip(660, 0.15, 'sine', 0.08),
  hit: () => blip(120, 0.3, 'sawtooth', 0.08),
}

/** Low hum in Blueprint mode while sound is on. */
export function syncHum() {
  const { sound, mode } = getState()
  try {
    if (sound && mode === 'blueprint') {
      if (hum) return
      const c = ac()
      c.resume()
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'sine'
      osc.frequency.value = 110
      gain.gain.value = 0
      gain.gain.linearRampToValueAtTime(0.04, c.currentTime + 1)
      osc.connect(gain).connect(c.destination)
      osc.start()
      hum = { osc, gain }
    } else if (hum) {
      const h = hum
      hum = null
      h.gain.gain.linearRampToValueAtTime(0, ac().currentTime + 0.4)
      setTimeout(() => h.osc.stop(), 500)
    }
  } catch { /* audio refused */ }
}
