import { useEffect, useRef } from 'react'
import { fit, loop, still } from '../lib/motion'

const rand = (a: number, b: number) => a + Math.random() * (b - a)

/** A few flakes behind the content, gone before the middle of the window. */
export function Snowfall() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (still) return
    const el = ref.current!
    let { c, w, h } = fit(el)
    const flakes = Array.from({ length: innerWidth < 700 ? 14 : 34 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), s: rand(0, 6) }))
    const stop = loop((now, dt) => {
      c.clearRect(0, 0, w, h)
      c.fillStyle = '#efe9ff'
      for (const f of flakes) {
        f.y += ((14 + f.z * 22) * dt) / h
        if (f.y > 1) { f.y = 0; f.x = Math.random() }
        c.globalAlpha = (0.2 + f.z * 0.45) * (1 - f.y)
        c.beginPath(); c.arc(f.x * w + Math.sin(now / 1800 + f.s) * 10, f.y * h, 0.7 + f.z * 1.1, 0, 7); c.fill()
      }
    })
    const resize = () => { ({ c, w, h } = fit(el)) }
    addEventListener('resize', resize)
    return () => { stop(); removeEventListener('resize', resize) }
  }, [])
  return <canvas className="snowfall" ref={ref} aria-hidden="true" />
}
