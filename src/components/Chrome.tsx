import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowUpRight, Check, Globe, Menu, Monitor, Moon, Palette, Sun, X, type IconNode } from 'lucide'
import { config } from '../config'
import { currencies, languages, setPrefs, usePrefs, useT } from '../lib/prefs'
import { schemes, siteThemes } from '../lib/themes'
import { Brand, Icon } from './icons'

const Logo = ({ size }: { size: number }) => <Link className="brand" to="/"><img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width={size} height={size} />Courage</Link>

// ---------------------------------------------------------------- currency, language and theme

type Option = { id: string; label: string; note?: string; icon?: IconNode; dot?: string }

/** A button with a list under it (or above it, in the footer). */
function Picker({ label, face, options, value, onPick, up }: { label: string; face: ReactNode; options: Option[]; value: string; onPick: (id: string) => void; up?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    ref.current!.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
    const away = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); return }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const list = [...ref.current!.querySelectorAll<HTMLElement>('[role="menuitemradio"]')], i = list.indexOf(document.activeElement as HTMLElement)
      list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus()
    }
    addEventListener('pointerdown', away); addEventListener('keydown', key)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', key) }
  }, [open])
  return (
    <div className={up ? 'picker up' : 'picker'} ref={ref}>
      <button type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{face}</button>
      {open && (
        <div role="menu" aria-label={label}>
          {options.map((o) => (
            <button type="button" role="menuitemradio" aria-checked={o.id === value} key={o.id} onClick={() => { onPick(o.id); setOpen(false) }}>
              {o.icon && <Icon node={o.icon} size={14} />}{o.dot && <i style={{ background: o.dot }} />}<span>{o.label}</span>{o.note && <small>{o.note}</small>}{o.id === value && <Icon node={Check} size={13} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const symbol = (currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')!.value

export function LanguagePicker({ up }: { up?: boolean }) {
  const t = useT(), { lang } = usePrefs()
  return <Picker up={up} label={t('Language')} face={<><Icon node={Globe} size={15} />{up && languages[lang]}</>} value={lang} onPick={(id) => setPrefs({ lang: id })}
    options={Object.entries(languages).map(([id, label]) => ({ id, label }))} />
}
function Controls() {
  const t = useT(), { currency, theme } = usePrefs()
  return (
    <div className="controls">
      <Picker label={t('Currency')} face={<b>{symbol(currency)}</b>} value={currency} onPick={(id) => setPrefs({ currency: id })} options={currencies.map((id) => ({ id, label: id, note: symbol(id) }))} />
      <LanguagePicker />
      <Picker label={t('Theme')} face={<Icon node={theme === 'Light' ? Sun : theme === 'Dark' ? Moon : theme === 'System' ? Monitor : Palette} size={15} />} value={theme} onPick={(id) => setPrefs({ theme: id })}
        options={[{ id: 'Light', label: t('Light'), icon: Sun }, { id: 'Dark', label: t('Dark'), icon: Moon }, { id: 'System', label: t('System'), icon: Monitor }, ...siteThemes.map((id) => ({ id, label: id, dot: schemes[id][2] }))]} />
    </div>
  )
}

// ---------------------------------------------------------------- top bar and footer

const BULBS = ['#ef4444', '#22c55e', '#facc15', '#3b82f6'], SAG = 13

/** Christmas lights: a wire clipped to the bar's lower edge, its bulbs taking turns. */
const Lights = () => (
  <div className="lights" aria-hidden="true">
    {Array.from({ length: 9 }, (_, i) => (
      <div key={i}>
        <svg viewBox={`0 0 100 ${SAG}`} preserveAspectRatio="none"><path d={`M0 0Q50 ${SAG * 2} 100 0`} /></svg>
        {BULBS.map((color, j) => {
          const at = (j + 0.5) / BULBS.length
          return <i key={color} style={{ left: `${at * 100}%`, top: 4 * SAG * at * (1 - at), color, animationDelay: `${j * -0.45}s` }} />
        })}
      </div>
    ))}
  </div>
)

const links = [['/', 'Home'], ['/games', 'Games'], ['/executors', 'Executors'], ['/showcases', 'Showcases'], ['/pricing', 'Pricing'], ['/tos', 'Terms']]

const Discord = () => <a className="discord" href={config.discord} target="_blank" rel="noreferrer" aria-label="Discord"><Brand name="discord" size={16} />Discord</a>

export function TopBar({ pathname }: { pathname: string }) {
  const t = useT(), [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  return (
    <header className={open ? 'top open' : 'top'}>
      {config.christmas && <Lights />}
      <Logo size={48} />
      <nav aria-label="Main">
        {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{t(label)}</NavLink>)}
        <div><Controls /><Discord /></div>{/* on a small screen these two move in here */}
      </nav>
      <div className="right">
        <Controls />
        <Discord />
        <Link className="get" to="/pricing">{t('Get Courage')}<Icon node={ArrowUpRight} size={14} /></Link>
        <button className="menu" aria-label={t('Menu')} aria-expanded={open} onClick={() => setOpen(!open)}><Icon node={open ? X : Menu} size={20} /></button>
      </div>
    </header>
  )
}

export function Footer() {
  const t = useT()
  return (
    <footer className="foot">
      <div>
        <div className="lead">
          <div><Logo size={62} /><p>{t('Scripts for the Roblox games you play, kept up to date.')}</p></div>
          <p><a href={config.discord} target="_blank" rel="noreferrer" aria-label="Discord"><Brand name="discord" /></a><a href={config.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><Brand name="youtube" /></a></p>
        </div>
        <div className="links">
          <nav aria-label="Courage"><b>Courage</b><Link to="/pricing">{t('Get Courage')}</Link><Link to="/games">{t('Games')}</Link><Link to="/showcases">{t('Showcases')}</Link></nav>
          <nav aria-label={t('Help')}><b>{t('Help')}</b><Link to="/faq">FAQ</Link><Link to="/executors">{t('Executor status')}</Link></nav>
          <nav aria-label={t('Community')}><b>{t('Community')}</b><a href={config.discord} target="_blank" rel="noreferrer">Discord</a><a href={config.youtube} target="_blank" rel="noreferrer">YouTube</a></nav>
          <nav aria-label={t('Legal')}><b>{t('Legal')}</b><Link to="/tos">{t('Terms')}</Link><Link to="/privacy">{t('Privacy')}</Link></nav>
        </div>
        <div className="end"><p>© 2026 Courage<br />{t('Not affiliated with Roblox Corporation.')}</p><LanguagePicker up /></div>
      </div>
    </footer>
  )
}
