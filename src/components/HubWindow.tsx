import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Search } from 'lucide'
import type { Ui, UiGroup, UiItem, UiPage, UiTab } from '../lib/data'
import { schemeOf, usePrefs } from '../lib/prefs'
import { schemeVars } from '../lib/themes'
import { Icon, MenuIcon } from './icons'

// The hub's menu in HTML: a port of the UI library (Library/src: Window, Container, Elements), with its sizes, colours and
// tween times, filled with the structure recorded from the real script (lib/data.ts `Ui`). Styles are in hub.css.
// Everything works as in game and nothing is sent or saved.

type Item<T extends UiItem['t']> = Extract<UiItem, { t: T }>
type Bind = { key: string; mode: 'Toggle' | 'Hold' }
type Hub = {
  v: Record<string, unknown>; set: (id: string, value: unknown) => void
  root: RefObject<HTMLDivElement | null>
  /** The open popup (one at a time, as in the library). */
  pop: { id: string; closing: boolean } | null; toggle: (id: string) => void; close: () => void
}
const Context = createContext<Hub>(null!)
const useHub = () => useContext(Context)
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))
const logo = `${import.meta.env.BASE_URL}logo.png`

/** Follows the pointer from a press until it is let go. */
function follow(e: React.PointerEvent, move: (e: PointerEvent) => void, end?: () => void) {
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); end?.() }
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
}
/** Drags an element around; `tap` runs when the pointer did not move. */
function drag(e: React.PointerEvent, el: HTMLElement, tap?: () => void) {
  const [x, y] = (el.dataset.at ?? '0,0').split(',').map(Number), { clientX, clientY } = e
  let moved = false
  follow(e, (m) => {
    const dx = m.clientX - clientX, dy = m.clientY - clientY
    if (!moved && Math.hypot(dx, dy) < 6) return
    moved = true
    el.dataset.at = `${x + dx},${y + dy}`; el.style.translate = `${x + dx}px ${y + dy}px`
  }, () => { if (!moved) tap?.() })
}

// ---------------------------------------------------------------- popups (Util.PlacePopup)

function Popup({ id, anchor, width, height, className = '', children }: { id: string; anchor: RefObject<HTMLElement | null>; width?: number; height: number; className?: string; children: ReactNode }) {
  const { pop, root } = useHub()
  const [at, setAt] = useState<CSSProperties>()
  const open = pop?.id === id
  useLayoutEffect(() => {
    if (!open) { setAt(undefined); return }
    const a = anchor.current!.getBoundingClientRect(), r = root.current!.getBoundingClientRect(), w = width ?? Math.max(150, a.width)
    const under = a.bottom + 4 + height <= innerHeight - 4
    setAt({ width: w, left: clamp(a.right - r.left - w, 4, r.width - w - 4), top: under ? a.bottom - r.top + 4 : a.top - r.top - height - 4 })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!open || !at || !root.current) return null
  return createPortal(<div className={`hp ${className} ${pop.closing ? 'closing' : ''}`} style={{ ...at, '--h': `${height}px` } as CSSProperties}>{children}</div>, root.current)
}

// ---------------------------------------------------------------- elements

function Switch({ item }: { item: Item<'toggle'> }) {
  const { v, set } = useHub(), uid = useId()
  return (
    <label className="hr toggle-row" data-l={item.label} htmlFor={uid}>
      <span className="ht">{item.label}</span>
      <span className="strip">
        {item.color && <Swatch id={`${item.id}#color`} def={item.color} />}
        {item.key && <KeyPicker id={`${item.id}#key`} />}
        <input id={uid} type="checkbox" role="switch" checked={!!v[item.id]} onChange={(e) => set(item.id, e.target.checked)} /><i className="sw" />
      </span>
    </label>
  )
}

const SHORT: Record<string, string> = { LeftShift: 'LShift', RightShift: 'RShift', LeftControl: 'LCtrl', RightControl: 'RCtrl', LeftAlt: 'LAlt', RightAlt: 'RAlt', CapsLock: 'Caps', Return: 'Enter' }
const DIGITS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
/** A browser key under its Roblox name. */
const keyName = (code: string) => code.startsWith('Key') ? code.slice(3) : code.startsWith('Digit') ? DIGITS[+code.slice(5)]
  : code.replace(/^(Shift|Control|Alt)(Left|Right)$/, '$2$1').replace('Enter', 'Return')

function KeyPicker({ id }: { id: string }) {
  const { v, set, toggle, pop } = useHub()
  const ref = useRef<HTMLButtonElement>(null)
  const [picking, setPicking] = useState(false)
  const bind = v[id] as Bind, bound = bind.key !== 'None'
  useEffect(() => { if (pop?.id !== id) setPicking(false) }, [pop, id])
  useEffect(() => {
    if (!picking) return
    const down = (e: KeyboardEvent) => {
      e.preventDefault(); e.stopImmediatePropagation()
      const key = keyName(e.code)
      set(id, { ...bind, key: key === 'Escape' || key === 'Backspace' ? 'None' : key }); setPicking(false)
    }
    addEventListener('keydown', down, true)
    return () => removeEventListener('keydown', down, true)
  })
  return (
    <>
      <button type="button" ref={ref} className={bound ? 'dots on' : 'dots'} aria-label="Keybind" data-tip="Keybind" onClick={() => toggle(id)}><i /><i /><i /></button>
      <Popup id={id} anchor={ref} width={196} height={110} className="keys">
        <b>Keybind</b>
        <div>
          <button type="button" className={picking || bound ? 'key on' : 'key'} onClick={() => setPicking(true)}>{picking ? 'Press a key...' : bound ? SHORT[bind.key] ?? bind.key : 'Click to bind'}</button>
          <button type="button" className="key cross" aria-label="Remove the key" data-tip="Remove the key" onClick={() => set(id, { ...bind, key: 'None' })} />
        </div>
        <div>{(['Toggle', 'Hold'] as const).map((mode) => <button type="button" key={mode} className={bind.mode === mode ? 'mode on' : 'mode'} onClick={() => set(id, { ...bind, mode })}>{mode}</button>)}</div>
      </Popup>
    </>
  )
}

// ---- colours (Elements/ColorPicker.lua)
const toHex = (h: number, s: number, v: number) => {
  const f = (n: number) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0') }
  return `#${f(5)}${f(3)}${f(1)}`
}
const toHsv = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), d = max - Math.min(r, g, b)
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, max && d / max, max] as const
}
function Swatch({ id, def }: { id: string; def: string }) {
  const { v, set, toggle } = useHub()
  const ref = useRef<HTMLButtonElement>(null), value = (v[id] as string) ?? def
  const [hsv, setHsv] = useState(() => toHsv(value)), [h, s, b] = hsv
  const pick = (e: React.PointerEvent, next: (x: number, y: number) => readonly [number, number, number]) => {
    const r = e.currentTarget.getBoundingClientRect()
    const to = (m: { clientX: number; clientY: number }) => {
      const c = next(clamp((m.clientX - r.left) / r.width, 0, 1), clamp((m.clientY - r.top) / r.height, 0, 1))
      setHsv(c); set(id, toHex(...c))
    }
    to(e); follow(e, to)
  }
  return (
    <>
      <button type="button" ref={ref} className="swatch" style={{ background: value }} aria-label="Color" onClick={() => toggle(id)} />
      <Popup id={id} anchor={ref} width={196} height={204} className="color">
        <div className="square" style={{ '--hue': `hsl(${h * 360} 100% 50%)` } as CSSProperties} onPointerDown={(e) => pick(e, (x, y) => [h, x, 1 - y])}><i style={{ left: `${s * 100}%`, top: `${(1 - b) * 100}%` }} /></div>
        <div className="hue" onPointerDown={(e) => pick(e, (x) => [x, s, b])}><i style={{ left: `${h * 100}%` }} /></div>
        <input type="text" aria-label="Hex colour" key={value} defaultValue={value}
          onBlur={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { set(id, e.target.value); setHsv(toHsv(e.target.value)) } else e.target.value = value }} />
      </Popup>
    </>
  )
}

function Slider({ item }: { item: Item<'slider'> }) {
  const { v, set } = useHub()
  const value = Number(v[item.id]), dec = item.dec ?? 0, shown = value.toFixed(dec) + (item.suffix ?? '')
  const at = `${((value - item.min) / (item.max - item.min || 1)) * 100}%`
  return (
    <div className="hr slider" data-l={item.label}>
      <span className="ht">{item.label}</span>
      <span className="rail"><i><b style={{ width: at }} /><em style={{ left: at }} /></i>
        <input type="range" aria-label={item.label} min={item.min} max={item.max} step={1 / 10 ** dec} value={value} onChange={(e) => set(item.id, +e.target.value)} />
      </span>
      <input type="text" className="val" aria-label={`${item.label} value`} key={shown} defaultValue={shown} onFocus={(e) => { e.target.value = '' }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={(e) => { const n = parseFloat(e.target.value.replace(/[^\d.-]/g, '')); e.target.value = shown; if (!Number.isNaN(n)) set(item.id, +clamp(n, item.min, item.max).toFixed(dec)) }} />
    </div>
  )
}

function Dropdown({ item }: { item: Item<'dropdown'> }) {
  const { v, set, toggle, close, pop } = useHub()
  const ref = useRef<HTMLButtonElement>(null), [q, setQ] = useState(''), id = `drop:${item.id}`
  const value = v[item.id], picked = Array.isArray(value) ? value as string[] : value ? [String(value)] : []
  const many = item.values.length > 12
  const pick = (x: string) => {
    if (!item.multi) { set(item.id, x); close() } else set(item.id, picked.includes(x) ? picked.filter((p) => p !== x) : item.values.filter((p) => p === x || picked.includes(p)))
  }
  return (
    <div className={item.label ? 'hr field' : 'hr field wide'} data-l={item.label}>
      {item.label && <span className="ht">{item.label}</span>}
      <button type="button" ref={ref} className="box drop" aria-expanded={pop?.id === id && !pop.closing} aria-label={item.label} onClick={() => { setQ(''); toggle(id) }}>
        <span className={picked.length ? '' : 'none'}>{picked.join(', ') || 'None'}</span><i className="chev" />
      </button>
      <Popup id={id} anchor={ref} height={clamp(item.values.length, 1, 8) * 28 + 8 + (many ? 34 : 0)} className="list">
        {many && <input type="text" placeholder="Search..." aria-label={`Search ${item.label}`} value={q} onChange={(e) => setQ(e.target.value)} />}
        <div>{item.values.filter((x) => x.toLowerCase().includes(q.toLowerCase())).map((x) => <button type="button" key={x} className={picked.includes(x) ? 'on' : ''} onClick={() => pick(x)}>{x}</button>)}</div>
      </Popup>
    </div>
  )
}

function Items({ items }: { items: UiItem[] }) {
  const { v, set } = useHub()
  return items.map((it, i) => {
    switch (it.t) {
      case 'toggle': return <Switch key={i} item={it} />
      case 'slider': return <Slider key={i} item={it} />
      case 'dropdown': return <Dropdown key={i} item={it} />
      case 'input': return (
        <label className={it.label ? 'hr field' : 'hr field wide'} data-l={it.label} key={i}>
          {it.label && <span className="ht">{it.label}</span>}
          <input type="text" className="box" placeholder={it.ph} value={String(v[it.id] ?? '')} onChange={(e) => set(it.id, e.target.value)} />
        </label>
      )
      case 'color': return <div className="hr" data-l={it.label} key={i}><span className="ht">{it.label}</span><span className="strip"><Swatch id={it.id} def={it.def ?? '#ffffff'} /></span></div>
      case 'button': return <div className="hr press" data-l={it.label} key={i}><button type="button">{it.label}</button></div>
      case 'label': return <p className="hr text" data-l={it.text} key={i}>{it.text}</p>
      case 'divider': return <hr key={i} />
      case 'dep': {
        const now = v[it.on], want = it.equals ?? true
        return (Array.isArray(now) ? now.includes(want as string) : now === want) ? <Items key={i} items={it.items} /> : null
      }
    }
  })
}

// ---------------------------------------------------------------- groupbox and tabbox (Container.lua)

function Groupbox({ g, id, shut, flip, inner, setInner }: { g: UiGroup; id: string; shut: boolean; flip: () => void; inner: number; setInner: (n: number) => void }) {
  return (
    <section className={shut ? 'gb shut' : 'gb'} data-g={id}>
      {g.tabs
        ? <div className="gb-tabs">{g.tabs.map((t, i) => <button type="button" key={t.name} className={i === inner ? 'on' : ''} onClick={() => setInner(i)}>{t.name}</button>)}</div>
        : <button type="button" className="gb-head" aria-expanded={!shut} onClick={flip}>{g.icon && <MenuIcon name={g.icon} size={19} />}<b>{g.title}</b><i className="chev" /></button>}
      <div className="clip"><div inert={shut}><Items items={g.tabs ? g.tabs[inner]?.items ?? [] : g.items ?? []} /></div></div>
    </section>
  )
}

// ---------------------------------------------------------------- the window (Window.lua)

const pagesOf = (t: UiTab): UiPage[] => t.pages?.length ? t.pages : [{ name: '', left: t.left ?? [], right: t.right ?? [] }]
const isFooter = (t: UiTab) => ['Profile', 'Settings', 'UI Settings'].includes(t.name)
/** A box goes to the column holding fewer boxes; the footer tabs and Credits keep the sides the script asked for. */
function columns(t: UiTab, p: UiPage): UiGroup[][] {
  if (isFooter(t) || t.name === 'Credits') return [p.left, p.right]
  const all = Array.from({ length: Math.max(p.left.length, p.right.length) }, (_, i) => [p.left[i], p.right[i]]).flat().filter(Boolean)
  return [all.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 1)]
}

/** The value every option starts with, by id. */
function defaults(ui: Ui) {
  const out: Record<string, unknown> = {}
  const walk = (x: unknown) => {
    if (Array.isArray(x)) return x.forEach(walk)
    if (!x || typeof x !== 'object') return
    const o = x as Item<'toggle'>
    if (typeof o.t === 'string' && o.id) {
      out[o.id] = o.t === 'toggle' ? !!o.def : o.def
      if (o.key) out[`${o.id}#key`] = { key: o.key, mode: 'Toggle' } satisfies Bind
    }
    Object.values(x).forEach(walk)
  }
  walk(ui.tabs)
  return out
}

// Small lights drifting behind the groupboxes.
const motes = Array.from({ length: 14 }, (_, i) => {
  const r = (n: number) => { const x = Math.sin((i + 1) * 127.1 + n * 311.7) * 43758.5; return x - Math.floor(x) }
  return { left: `${3 + r(1) * 94}%`, top: `${15 + r(2) * 85}%`, width: 2 + Math.round(r(3) * 2), opacity: 0.3 + r(4) * 0.35, animationDuration: `${7 + r(5) * 8}s`, '--x': `${(r(6) - 0.5) * 80}px`, '--y': `${-65 - r(7) * 100}px` } as CSSProperties
})

/** The cat on the window's top edge. It naps after a while and likes being petted. */
function EdgeCat() {
  const [pose, setPose] = useState<'sit' | 'love' | 'sleep'>('sit')
  useEffect(() => {
    if (pose === 'sleep') return
    const timer = setTimeout(() => setPose(pose === 'love' ? 'sit' : 'sleep'), pose === 'love' ? 1600 : 12000)
    return () => clearTimeout(timer)
  }, [pose])
  return <button type="button" className={`cat edge ${pose}`} aria-label="Pet the Courage cat" onClick={() => setPose('love')} />
}

type Hit = { text: string; where: string; tab: number; page: number; box: string; inner: number }

export default function HubWindow({ ui, onUnload }: { ui: Ui; onUnload: () => void }) {
  const { theme: siteTheme } = usePrefs()
  const root = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), find = useRef<HTMLInputElement>(null), findBox = useRef<HTMLLabelElement>(null)
  // it opens in the site's theme; the hub has no light one
  const [v, setV] = useState<Record<string, unknown>>(() => ({ ...defaults(ui), ThemeManager_ThemeList: schemeOf(siteTheme).replace('Light', 'Courage') }))
  const tabs = useMemo(() => [...ui.tabs.filter((t) => !isFooter(t)), ...ui.tabs.filter(isFooter).sort((a) => (a.name === 'Profile' ? -1 : 1))], [ui])
  const [tab, setTab] = useState(() => Math.max(0, tabs.findIndex((t) => t.name !== 'Credits' && JSON.stringify(t).includes('"t":"toggle"'))))
  const [sub, setSub] = useState<Record<number, number>>({}), [shut, setShut] = useState<Record<string, boolean>>({}), [inner, setInner] = useState<Record<string, number>>({})
  const [pop, setPop] = useState<Hub['pop']>(null), [shown, setShown] = useState(true), [q, setQ] = useState('')
  const [ask, setAsk] = useState<'unload' | 'tab' | null>(null), [tip, setTip] = useState<{ text: string; left: number; top: number } | null>(null)
  const pages = pagesOf(tabs[tab]), page = clamp(sub[tab] ?? 0, 0, pages.length - 1)
  const set = (id: string, value: unknown) => setV((old) => ({ ...old, [id]: value }))
  const close = () => { setPop((p) => p && { ...p, closing: true }); setTimeout(() => setPop((p) => (p?.closing ? null : p)), 140) }
  const toggle = (id: string) => { if (pop?.id === id && !pop.closing) close(); else setPop({ id, closing: false }) }
  const flip = () => { close(); setTip(null); setShown((s) => !s) }

  // Right Shift hides and shows the menu, Ctrl + K searches, and a bound key switches its feature, as in game.
  useEffect(() => {
    const bound = (key: string) => Object.entries(v).filter(([id, b]) => id.endsWith('#key') && (b as Bind).key === key).map(([id, b]) => [id.slice(0, -4), (b as Bind).mode] as const)
    const down = (e: KeyboardEvent) => {
      if (e.code === 'KeyK' && e.ctrlKey) { e.preventDefault(); find.current?.focus(); return }
      if ((e.target instanceof HTMLInputElement && e.target.type === 'text') || e.repeat || e.ctrlKey || e.metaKey) return
      if (e.code === 'ShiftRight') flip()
      for (const [id, mode] of bound(keyName(e.code))) setV((old) => ({ ...old, [id]: mode === 'Hold' || !old[id] }))
    }
    const up = (e: KeyboardEvent) => { for (const [id, mode] of bound(keyName(e.code))) if (mode === 'Hold') set(id, false) }
    addEventListener('keydown', down); addEventListener('keyup', up)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up) }
  })

  const font = String(v.ThemeManager_Font ?? 'Montserrat')
  useEffect(() => {
    if (font === 'Inter' || font === 'Montserrat') return // the site itself loads these two
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${font.replace(' ', '+')}:wght@500;700&display=swap` })
    document.head.append(link)
    return () => link.remove()
  }, [font])

  // Universal search (Search.lua): every matching control and groupbox of every tab.
  const query = q.trim().toLowerCase()
  const hits = useMemo(() => {
    const out: Hit[] = []
    if (!query) return out
    tabs.forEach((t, ti) => pagesOf(t).forEach((p, pi) => [...p.left, ...p.right].forEach((g) => {
      const where = t.name + (p.name ? ` / ${p.name}` : ''), at = { tab: ti, page: pi, box: `${t.name}/${p.name}/${g.title}` }
      if (!g.tabs && g.title.toLowerCase().includes(query)) out.push({ text: g.title, where, inner: 0, ...at })
      const scan = (items: UiItem[], inner: number, trail: string) => items.forEach((it) => {
        if (it.t === 'dep') { scan(it.items, inner, trail); return }
        const text = it.t === 'divider' ? '' : it.t === 'label' ? it.text : it.label
        if (text.toLowerCase().includes(query)) out.push({ text, where: trail, inner, ...at })
      })
      if (g.tabs) g.tabs.forEach((x, i) => scan(x.items, i, `${where} / ${x.name}`))
      else scan(g.items ?? [], 0, `${where} / ${g.title}`)
    })))
    return out.slice(0, 40)
  }, [query, tabs])
  const reveal = (hit: Hit) => {
    setQ(''); close(); setTab(hit.tab)
    setSub((s) => ({ ...s, [hit.tab]: hit.page })); setShut((s) => ({ ...s, [hit.box]: false })); setInner((s) => ({ ...s, [hit.box]: hit.inner }))
    setTimeout(() => {
      const box = body.current?.querySelector<HTMLElement>(`[data-g="${CSS.escape(hit.box)}"]`)
      const row = [...(box?.querySelectorAll<HTMLElement>('[data-l]') ?? [])].find((el) => el.dataset.l === hit.text) ?? box
      if (!row || !body.current) return
      body.current.scrollTop += row.getBoundingClientRect().top - body.current.getBoundingClientRect().top - 70
      row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1400)
    }, 60)
  }

  const tabButton = (t: UiTab, i: number) => (
    <button type="button" key={t.name} role="tab" aria-selected={i === tab} aria-label={t.name} data-tip={t.name} className={i === tab ? 'on' : ''} onClick={() => { close(); setTab(i) }}>
      <MenuIcon name={t.name === 'UI Settings' || t.name === 'Settings' ? 'Settings2' : t.icon} size={21} />
    </button>
  )
  const press = (e: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect(), dot = document.createElement('i') // a soft circle grows from the pointer
    dot.className = 'ripple'; dot.style.left = `${e.clientX - r.left}px`; dot.style.top = `${e.clientY - r.top}px`
    dot.onanimationend = () => dot.remove()
    root.current!.append(dot)
    if (pop && !(e.target as Element).closest('.hp, .drop, .dots, .swatch, .find')) close()
  }
  const hover = (e: React.PointerEvent) => {
    const el = e.pointerType === 'mouse' ? (e.target as Element).closest<HTMLElement>('[data-tip]') : null
    if (!el) { if (tip) setTip(null); return }
    const a = el.getBoundingClientRect(), r = root.current!.getBoundingClientRect()
    if (tip?.text !== el.dataset.tip) setTip({ text: el.dataset.tip!, left: a.right - r.left + 8, top: a.top - r.top + a.height / 2 })
  }

  return (
    <Context.Provider value={{ v, set, root, pop, toggle, close }}>
      <div className="hub" style={{ ...schemeVars(String(v.ThemeManager_ThemeList)), fontFamily: `'${font}', sans-serif` } as CSSProperties}>
        <button type="button" className="pill" aria-label="Open or close the menu" onPointerDown={(e) => drag(e, e.currentTarget, flip)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() } }}>
          <img src={logo} alt="" width="24" height="24" draggable={false} /><b>Courage</b>
          <span className="wave">{[8, 16, 22, 12, 18, 9].map((h, i) => <i key={i} style={{ '--t': h, animationDuration: `${0.42 + i * 0.07}s`, animationDelay: `${i * 0.05}s` } as CSSProperties} />)}</span>
        </button>
        <div className={shown ? 'hw' : 'hw off'} ref={root} inert={!shown} onPointerDownCapture={press} onPointerOver={hover} onPointerLeave={() => setTip(null)}>
          <EdgeCat />
          <header onPointerDown={(e) => { if (!(e.target as Element).closest('button, .find')) drag(e, root.current!) }}>
            <img src={logo} alt="" width="46" height="46" draggable={false} />
            <div><b>Courage Hub</b><small>Courage Hub | {ui.game}</small></div>
            <label className="find" ref={findBox}><Icon node={Search} size={14} />
              <input type="text" ref={find} placeholder="Search..." aria-label="Search the menu" value={q} onChange={(e) => { setQ(e.target.value); setPop(e.target.value.trim() ? { id: 'find', closing: false } : null) }} /><kbd>Ctrl + K</kbd>
            </label>
            <button type="button" className="min" aria-label="Minimize" onClick={flip} />
            <button type="button" className="cross" aria-label="Close the menu" onClick={() => setAsk('unload')} />
          </header>
          <div className="side" role="tablist" aria-label="Menu tabs">
            <div>
              {tabs.map((t, i) => !isFooter(t) && tabButton(t, i))}
              <button type="button" className="plus" aria-label="New tab" data-tip="New tab" onClick={() => setAsk('tab')} />
            </div>
            <hr />
            {tabs.map((t, i) => isFooter(t) && tabButton(t, i))}
          </div>
          <div className="pane" role="tabpanel">
            {motes.map((style, i) => <i className="mote" key={i} style={style} />)}
            {pages.length > 1 && <div className="subs">{pages.map((p, i) => <button type="button" key={p.name} className={i === page ? 'on' : ''} onClick={() => { close(); setSub({ ...sub, [tab]: i }) }}>{p.name}</button>)}</div>}
            <div className="scroll" ref={body} key={`${tab}/${page}`} onScroll={() => pop && !pop.closing && close()}>
              <div className="cols">
                {columns(tabs[tab], pages[page]).map((list, c) => (
                  <div key={c}>{list.map((g, i) => {
                    const id = `${tabs[tab].name}/${pages[page].name}/${g.title}`
                    return <Groupbox key={g.title + i} g={g} id={id} shut={!!shut[id]} flip={() => setShut({ ...shut, [id]: !shut[id] })} inner={inner[id] ?? 0} setInner={(n) => setInner({ ...inner, [id]: n })} />
                  })}</div>
                ))}
              </div>
            </div>
            <i className="veil" key={`veil${tab}/${page}`} />
          </div>
          <Popup id="find" anchor={findBox} width={300} height={clamp(hits.length, 1, 7) * 40 + 8} className="hits">
            {hits.length ? hits.map((h, i) => <button type="button" key={i} onClick={() => reveal(h)}><b>{h.text}</b><small>{h.where}</small></button>) : <p>Nothing found</p>}
          </Popup>
          {tip && <span className="tip" style={{ left: tip.left, top: tip.top }}>{tip.text}</span>}
          <i className="cover" key={String(shown)} />
          {ask && (
            <div className="ask" role="alertdialog" aria-label={ask === 'unload' ? 'Close Courage Hub?' : 'New tab'}>
              <div>
                <b>{ask === 'unload' ? 'Close Courage Hub?' : 'New tab'}</b>
                <p>{ask === 'unload' ? 'This unloads the script and removes the menu.' : 'In game you make your own tab here and drag the features you use into it.'}</p>
                <p>{ask === 'unload' ? <><button type="button" onClick={() => setAsk(null)}>Cancel</button><button type="button" className="red" onClick={onUnload}>Unload</button></> : <button type="button" onClick={() => setAsk(null)}>OK</button>}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </Context.Provider>
  )
}
