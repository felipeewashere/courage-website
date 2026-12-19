import { useEffect, useRef } from 'react'
import { still } from '../lib/motion'

// The Courage cat lives on the bottom edge of the window. Scrolling down the page sends it walking to the right,
// scrolling up sends it back. It sits when it gets there, falls asleep when nothing happens, and likes being petted.

// Frames of cat-santa.png / cat-plain.png, left to right.
const SIT = 4, LOVE = 5, SLEEP = 6
const STRIDE = 13   // pixels walked per frame
const SPEED = 520   // pixels per second, at most

export default function Cat() {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const el = ref.current!
    let x = 0, dir = 1, walked = 0, raf = 0, last = 0, sleep = 0, love = 0
    const show = (i: number) => { el.style.backgroundPositionX = `${(i / 7) * 100}%` }
    const target = () => {
      const room = innerWidth - el.offsetWidth - 24, max = document.documentElement.scrollHeight - innerHeight
      return 12 + room * (max > 0 ? Math.min(1, scrollY / max) : 0)
    }
    const put = () => { el.style.transform = `translateX(${x}px) scaleX(${dir})` }
    const rest = () => { show(SIT); clearTimeout(sleep); sleep = window.setTimeout(() => show(SLEEP), 9000) }
    const step = (now: number) => {
      const gap = target() - x, dt = Math.min(0.05, (now - last) / 1000)
      last = now; raf = 0
      if (Math.abs(gap) < 2) { if (!love) rest(); return }
      const move = Math.sign(gap) * Math.min(Math.abs(gap), Math.max(60, Math.min(SPEED, Math.abs(gap) * 4)) * dt)
      dir = Math.sign(gap); x += move; walked += Math.abs(move)
      if (!love) show(Math.floor(walked / STRIDE) % 4)
      put()
      raf = requestAnimationFrame(step)
    }
    const go = () => {
      if (still) { x = target(); put(); return }
      if (raf || Math.abs(target() - x) < 8) return
      clearTimeout(sleep); last = performance.now(); raf = requestAnimationFrame(step)
    }
    const pet = () => { show(LOVE); clearTimeout(love); clearTimeout(sleep); love = window.setTimeout(() => { love = 0; rest() }, 1600) }
    x = target(); put(); rest()
    addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); el.addEventListener('click', pet)
    return () => {
      cancelAnimationFrame(raf); clearTimeout(sleep); clearTimeout(love)
      removeEventListener('scroll', go); removeEventListener('resize', go); el.removeEventListener('click', pet)
    }
  }, [])
  return <button className="cat walker" ref={ref} aria-label="Pet the Courage cat" />
}
