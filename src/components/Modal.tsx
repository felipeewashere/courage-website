import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide'
import { useT } from '../lib/prefs'
import { Icon } from './icons'

/** A window over the page. Escape, the cross and (unless `stay`) a click beside it close it. */
export default function Modal({ label, className, stay, onClose, children }: { label: string; className: string; stay?: boolean; onClose: () => void; children: ReactNode }) {
  const t = useT(), ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => { el.close(); document.documentElement.style.overflow = '' }
  }, [])
  return (
    <dialog ref={ref} className={className} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose() }} onPointerDown={(e) => { if (!stay && e.target === e.currentTarget) onClose() }}>
      <button className="close" onClick={onClose} aria-label={t('Close')}><Icon node={X} size={16} /></button>
      {children}
    </dialog>
  )
}
