import { gsap, reducedMotion } from '../../lib/motion'

/**
 * Tiny imperative toast used by Contact and Footer ("Email copied").
 * It lives outside React so any section can call it without a provider,
 * and it keeps one polite live region in the DOM so screen readers announce it.
 */
let el: HTMLDivElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined

function ensure() {
  if (el) return el
  el = document.createElement('div')
  el.setAttribute('role', 'status')
  el.setAttribute('aria-live', 'polite')
  el.className =
    'hud pointer-events-none fixed bottom-6 left-1/2 z-[120] flex items-center gap-2 rounded-full border border-line bg-fg px-5 py-3 text-bg shadow-2xl'
  document.body.appendChild(el)
  gsap.set(el, { xPercent: -50, yPercent: 160, opacity: 0 })
  return el
}

export function toast(message: string) {
  const node = ensure()
  // Set the text on the next frame so the live region exists before it changes.
  requestAnimationFrame(() => {
    node.innerHTML = '<span aria-hidden="true" style="display:inline-block;width:8px;height:8px;border-radius:99px;background:var(--signal)"></span>'
    node.append(document.createTextNode(message))
    const rm = reducedMotion()
    gsap.killTweensOf(node)
    gsap.fromTo(node, { yPercent: rm ? 0 : 160, opacity: 0 }, { yPercent: 0, opacity: 1, duration: rm ? 0.15 : 0.6, ease: 'expo.out' })
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => {
      gsap.to(node, { yPercent: rm ? 0 : 160, opacity: 0, duration: rm ? 0.15 : 0.5, ease: 'expo.in' })
    }, 2200)
  })
}

/** Copy text from a click handler; resolves true on success. Clipboard can be refused in sandboxed iframes. */
export async function copyText(text: string) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('no clipboard')
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older fallback: a hidden textarea + execCommand, still inside the user gesture.
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}
