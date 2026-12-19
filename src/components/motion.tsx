import type { ReactNode } from 'react'
import { useSeen } from '../lib/motion'

/** Content that fades up the first time it is scrolled to. */
export function Rise({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useSeen<HTMLDivElement>((el) => el.classList.add('in'))
  return <div ref={ref} className={`rise ${className}`}>{children}</div>
}

/** A small set of choices in one rounded bar. */
export function Segment({ items, value, onPick, label }: { items: string[]; value: string; onPick: (v: string) => void; label: string }) {
  return (
    <div className="segment" role="group" aria-label={label}>
      {items.map((x) => <button type="button" key={x} className={x === value ? 'on' : ''} aria-pressed={x === value} onClick={() => onPick(x)}>{x}</button>)}
    </div>
  )
}
