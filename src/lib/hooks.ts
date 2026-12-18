import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from './motion'

export const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/** Scoped GSAP context: animations created in fn are reverted on unmount. */
export function useGsap(fn: (ctx: gsap.Context) => void | (() => void), deps: unknown[] = []) {
  const scope = useRef<HTMLElement>(null)
  useIso(() => {
    const ctx = gsap.context((self) => fn(self), scope.current ?? undefined)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return scope
}

/** True once the element has entered the viewport. */
export function useInView<T extends Element>(margin = '0px 0px -15% 0px') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [margin])
  return [ref, seen] as const
}

/** True while the element is on screen (used to pause WebGL rendering). */
export function useOnScreen<T extends Element>(threshold = 0) {
  const ref = useRef<T>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [threshold])
  return [ref, on] as const
}
