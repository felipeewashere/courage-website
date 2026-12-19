import { useState } from 'react'
import { Play } from 'lucide'
import { Brand, Icon } from '../components/icons'
import { Rise } from '../components/motion'
import { config } from '../config'
import { useFile, type Video } from '../lib/data'
import { usePrefs, useT } from '../lib/prefs'
import { PageHead } from './shared'

/** One video; it plays in its card. The newest one is the wide card with the large thumbnail. */
function Clip({ v, latest = false }: { v: Video; latest?: boolean }) {
  const t = useT(), { lang } = usePrefs(), [play, setPlay] = useState(false), [big, setBig] = useState(latest)
  const className = latest ? 'video latest' : 'video'
  if (play) return <div className={className}><iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1`} title={v.title} allow="autoplay; encrypted-media; fullscreen" /></div>
  return (
    <button type="button" className={className} onClick={() => setPlay(true)} aria-label={`Play: ${v.title}`}>
      {/* a video without a large thumbnail gets a 120 px grey picture from YouTube */}
      <img src={`https://i.ytimg.com/vi/${v.id}/${big ? 'maxresdefault' : 'hqdefault'}.jpg`} alt="" loading={latest ? 'eager' : 'lazy'}
        onError={() => setBig(false)} onLoad={(e) => { if (big && e.currentTarget.naturalWidth <= 120) setBig(false) }} />
      <i><Icon node={Play} size={latest ? 24 : 15} /></i>
      <span>
        <small>{latest && <em>{t('Latest upload')}</em>}{new Date(v.published).toLocaleDateString(lang, { month: 'short', day: 'numeric', year: 'numeric' })}</small>
        <b>{v.title}</b>
      </span>
    </button>
  )
}

export function Showcases() {
  const t = useT(), videos = useFile<Video[]>('data/showcases.json', [])
  return (
    <div className="page">
      <div className="split">
        <PageHead title={t('Showcases')}><p>{t('The scripts in action.')}</p></PageHead>
        <a className="yt" href={config.youtube} target="_blank" rel="noreferrer"><Brand name="youtube" size={17} />{t('YouTube channel')}</a>
      </div>
      {videos === null ? <p className="empty">{t('Loading…')}</p> : !videos.length ? <p className="empty">{t('The videos could not be loaded right now.')}</p> : (
        <>
          <Clip v={videos[0]} latest />
          <div className="grid three">{videos.slice(1).map((v) => <Rise key={v.id}><Clip v={v} /></Rise>)}</div>
        </>
      )}
    </div>
  )
}
