import { useEffect, useRef } from 'react'

/** The visitor asked their system for less motion: everything holds still. */
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Calls `draw` every frame while the tab is visible, or once when motion is off. Returns a stop function. */
export function loop(draw: (now: number, dt: number) => void) {
  let raf = 0, last = performance.now()
  const frame = (now: number) => {
    if (!still) raf = requestAnimationFrame(frame)
    draw(now, Math.min(0.05, (now - last) / 1000))
    last = now
  }
  raf = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(raf)
}

/** Sizes a canvas to its box in device pixels and returns its context, scaled so drawing uses CSS pixels. */
export function fit(canvas: HTMLCanvasElement) {
  const d = Math.min(devicePixelRatio, 2), w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = w * d; canvas.height = h * d
  const c = canvas.getContext('2d')!
  c.setTransform(d, 0, 0, d, 0, 0)
  return { c, w, h }
}

/** Runs `fn` once, the first time the element scrolls into view. */
export function useSeen<T extends Element>(fn: (el: T) => void) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(e.target as T) } }, { threshold: 0.05 })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}
