import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import HubWindow from '../components/HubWindow'
import Modal from '../components/Modal'
import { config } from '../config'
import games from '../games.json'
import { loadUi, useFile, useScripts, type Script, type Ui } from '../lib/data'
import { still } from '../lib/motion'
import { useT } from '../lib/prefs'
import { PageHead, SearchBox } from './shared'

const useCovers = () => {
  const covers = useFile<Record<string, string>>('data/covers.json', {}) ?? {}
  return (s: Script) => s.cover_url || (covers[s.slug] && import.meta.env.BASE_URL + covers[s.slug])
}
function Suggest() {
  const t = useT()
  return <p className="suggest">{t('Want another game?')} <a href={config.discord} target="_blank" rel="noreferrer"><code>{t('Suggest it in our Discord')}</code></a></p>
}

// ---------------------------------------------------------------- home: two rows of games sliding past each other

export function MovingGames({ rows }: { rows: Script[] }) {
  const t = useT(), cover = useCovers(), half = Math.ceil(rows.length / 2)
  if (!rows.length) return null
  return (
    <section className="moving">
      <div className="wrap bar"><h2>{t('Supported games')}</h2><Link to="/games">{t('All games')} →</Link></div>
      {[rows.slice(0, half), rows.slice(half)].map((list, r) => (
        <div className="lane" key={r}>
          <div style={{ animationDuration: `${list.length * 7}s`, animationDirection: r ? 'reverse' : 'normal' }}>
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1}>{list.map((s) => (
                <Link key={s.slug} to={`/games?game=${s.slug}`} tabIndex={copy ? -1 : undefined}>
                  <img src={cover(s)} alt="" draggable={false} /><small>{t('{n} features', s.controls)}</small><b>{s.name}</b>
                </Link>
              ))}</div>
            ))}
          </div>
        </div>
      ))}
      <Suggest />
    </section>
  )
}

// ---------------------------------------------------------------- one game: its picture fills the window and its menu opens on it

function Stage({ script: s, cover, onClose }: { script: Script; cover?: string; onClose: () => void }) {
  const t = useT(), [ui, setUi] = useState<Ui | null | 'error'>(null)
  useEffect(() => {
    let live = true
    loadUi(s).then((u) => live && setUi(u)).catch(() => live && setUi('error'))
    return () => { live = false }
  }, [s])
  return (
    <Modal className="stage" label={s.name} stay onClose={onClose}>
      <img className="world" src={cover} alt="" />
      {ui === 'error' ? <p className="empty">{t('This menu could not be loaded.')}</p> : ui && <HubWindow ui={ui} onUnload={onClose} />}
      <footer><p><b>{s.name}</b><span>{t('Click around: it works like the real one. Nothing is saved.')}</span></p><Link className="btn primary" to="/pricing">{t('Get Courage')}</Link></footer>
    </Modal>
  )
}

// ---------------------------------------------------------------- the games page: rows of panels, the one under the pointer opens up

const PER_ROW = 5

export function Games() {
  const t = useT(), rows = useScripts(), cover = useCovers()
  const [q, setQ] = useState(''), [wide, setWide] = useState<Record<number, number>>({})
  const [params, setParams] = useSearchParams()
  const [slug, setSlug] = useState(params.get('game'))
  const pressed = useRef<HTMLImageElement>(null)
  useEffect(() => setSlug(params.get('game')), [params])
  useEffect(() => { for (const w of [500, 600, 700]) document.fonts.load(`${w} 14px Montserrat`).catch(() => {}) }, []) // the menu's font
  const shown = (rows ?? []).filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()))
  const open = rows?.find((s) => s.slug === slug)

  /** The panel's picture grows into the stage (and back), where the browser can do it. */
  const go = (next: string | null) => {
    const img = pressed.current, mark = (on: boolean) => img?.style.setProperty('view-transition-name', on ? 'world' : 'none')
    const change = () => { flushSync(() => setSlug(next)); setParams(next ? { game: next } : {}, { replace: true }) }
    if (!('startViewTransition' in document) || still || !img?.isConnected) { change(); return }
    if (next) mark(true)
    document.startViewTransition(() => { mark(!next); change() }).finished.finally(() => mark(false))
  }
  return (
    <div className="page broad">
      <PageHead title={t('Games')}><p>{t('Pick a game and its menu opens, just like in game.')}</p></PageHead>
      <SearchBox label={t('Search games')} value={q} onChange={(x) => { setQ(x); setWide({}) }} />
      {rows === null ? <p className="empty">{t('Loading…')}</p> : !shown.length && <p className="empty">{t('No game matches.')}</p>}
      {Array.from({ length: Math.ceil(shown.length / PER_ROW) }, (_, r) => {
        const row = shown.slice(r * PER_ROW, (r + 1) * PER_ROW), at = wide[r] ?? r % row.length
        return (
          <div className="panels" key={r}>
            {row.map((s, i) => (
              <button type="button" key={s.slug} className={at === i ? 'on' : ''} aria-label={`${s.name}: ${t('Open the menu')}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setWide({ ...wide, [r]: i })} onFocus={() => setWide({ ...wide, [r]: i })}
                onClick={(e) => { pressed.current = e.currentTarget.querySelector('img'); go(s.slug) }}>
                <img src={cover(s)} alt="" draggable={false} />
                <b className="spine">{s.name}</b>
                <span className="face">
                  <b>{s.name}</b>
                  <span>{games.find((g) => g.slug === s.slug)?.about}</span>
                  {!!s.top?.length && <span className="tags">{s.top.map((x) => <i key={x}>{x}</i>)}</span>}
                  <span className="cta">{t('Open the menu')} →<small>{t('{n} features', s.controls)}</small></span>
                </span>
              </button>
            ))}
          </div>
        )
      })}
      <Suggest />
      {open && <Stage key={open.slug} script={open} cover={cover(open)} onClose={() => go(null)} />}
    </div>
  )
}
