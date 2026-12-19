import { useState } from 'react'
import { Check, ExternalLink, Minus, ShieldAlert, ShieldCheck, Terminal } from 'lucide'
import { Brand, Icon } from '../components/icons'
import Modal from '../components/Modal'
import { Segment } from '../components/motion'
import { config } from '../config'
import { useT } from '../lib/prefs'
import { describe, detectionOf, isExternal, priceOf, sorted, statusOf, suncOf, useExecutors, type Executor } from '../lib/weao'
import { PageHead, SearchBox } from './shared'

/** The executor's own logo: WEAO's, else its website icon, else a plain terminal. */
function Logo({ src, size }: { src: (string | undefined)[]; size: number }) {
  const [bad, setBad] = useState(0), url = src.filter(Boolean)[bad]
  return <span className="logo" style={{ width: size, height: size }}>{url ? <img src={url} alt="" onError={() => setBad(bad + 1)} /> : <Icon node={Terminal} size={size / 2} />}</span>
}

function Meter({ label, value = 0 }: { label: string; value?: number }) {
  return <div className="meter"><span>{label}<b>{value ? `${value}%` : 'N/A'}</b></span><i><b style={{ width: `${value}%` }} className={value >= 90 ? 'up' : value >= 60 ? 'warn' : 'down'} /></i></div>
}

/** One large screenshot and the others under it. A picture that does not load is left out. */
function Shots({ list, name }: { list: string[]; name: string }) {
  const t = useT(), [at, setAt] = useState(list[0]), [bad, setBad] = useState<string[]>([]), [ready, setReady] = useState('')
  const good = list.filter((s) => !bad.includes(s)), now = good.includes(at) ? at : good[0]
  if (!now) return <p className="noshots">{t('No screenshots yet.')}</p>
  return (
    <div className="shots">
      <a className={ready === now ? '' : 'wait'} href={now} target="_blank" rel="noreferrer"><img key={now} src={now} alt={`${name} screenshot`} fetchPriority="high" onLoad={() => setReady(now)} onError={() => setBad((b) => [...b, now])} /></a>
      {good.length > 1 && <div>{good.map((s, i) => (
        <button type="button" key={s} className={s === now ? 'on' : ''} aria-label={`Screenshot ${i + 1}`} onClick={() => setAt(s)}><img src={s} alt="" fetchPriority="low" onError={() => setBad((b) => [...b, s])} /></button>
      ))}</div>}
    </div>
  )
}

/** The window with everything WEAO knows about one executor. The bar at its bottom, with the price and the link to its own site, always shows. */
function Info({ e, icon, onClose }: { e: Executor; icon?: string; onClose: () => void }) {
  const t = useT(), [tone, status] = statusOf(e), [detection, bad] = detectionOf(e), lines = describe(e)
  const extras = [['Decompiler', e.decompiler], ['Multi-inject', e.multiInject], ['Client mods', e.clientmods], ['RakNet', e.raknet]] as const
  const host = e.websitelink && new URL(e.websitelink).hostname.replace(/^www\./, '').replace('discord.gg', 'Discord')
  return (
    <Modal className="details" label={e.title} onClose={onClose}>
      <div>
        <header>
          <Logo src={[e.slug?.logo, icon]} size={56} />
          <div><h2>{e.title}</h2><p>{e.version} · {e.platform}{isExternal(e) && ' external'}{e.slug?.owner && ` · ${t('by {n}', e.slug.owner)}`}</p></div>
        </header>
        <p className="chips"><span className={tone}>{t(status)}</span><span>{t(priceOf(e))}</span>{e.beta && <span>Beta</span>}<span>{t('Last updated {n}', e.updatedDate)}</span></p>
        <Shots list={e.slug?.screenshots ?? []} name={e.title} />
        <div className="meters"><Meter label="sUNC" value={suncOf(e)} /><Meter label="UNC" value={e.uncPercentage} /></div>
        <ul className="has">{extras.map(([name, on]) => <li key={name} className={on ? 'on' : ''}><Icon node={on ? Check : Minus} size={13} />{name}</li>)}</ul>
        <div className={bad ? 'detect bad' : 'detect'}><Icon node={bad ? ShieldAlert : ShieldCheck} size={17} /><div><small>{t('Detection')}</small><p>{detection}</p>{e.detectionReason && <p className="muted">{e.detectionReason}</p>}</div></div>
        <div className="words">{lines.length ? lines.map((l, i) => <p key={i} className={l[0] === '•' ? 'li' : ''}>{l}</p>) : <p>{t('No description yet.')}</p>}</div>
      </div>
      <footer>
        <b>{t(priceOf(e))}</b>
        {e.discordlink && <a className="btn" href={e.discordlink} target="_blank" rel="noreferrer" aria-label={`${e.title} Discord`}><Brand name="discord" size={15} />Discord</a>}
        {host && <a className="btn primary" href={e.websitelink} target="_blank" rel="noreferrer">{t(e.free ? 'Get it on {n}' : 'Buy on {n}', host)}<Icon node={ExternalLink} size={13} /></a>}
      </footer>
    </Modal>
  )
}

const platforms = ['All', 'Windows', 'Mac', 'Android', 'iOS'], filters = ['All', 'Updated', 'Not updated', 'Free', 'Paid']

export function Executors() {
  const t = useT(), data = useExecutors()
  const [q, setQ] = useState(''), [platform, setPlatform] = useState('All'), [filter, setFilter] = useState('All'), [id, setId] = useState<string | null>(null)
  const all = sorted(data?.list ?? []), find = q.trim().toLowerCase(), open = all.find((e) => e._id === id)
  const rows = all.filter((e) => (!find || `${e.title} ${e.version}`.toLowerCase().includes(find)) && (platform === 'All' || e.platform === platform)
    && (filter === 'All' || (filter === 'Updated' ? e.updateStatus : filter === 'Not updated' ? !e.updateStatus : filter === 'Free' ? e.free : !e.free)))
  const v = data?.versions
  const versions = [['Windows', v?.WindowsResponse?.version ?? v?.Windows], ['Mac', v?.MacResponse?.version ?? v?.Mac], ['Android', v?.Android], ['iOS', v?.iOS]].filter((x) => x[1])
  return (
    <div className="page">
      <PageHead title={t('Executors')}><p>{t('Live status from WEAO. Click one for the details.')}</p></PageHead>
      <div className="filters">
        <SearchBox label={t('Search executors')} value={q} onChange={setQ} />
        <Segment label="Platform" items={platforms} value={platform} onPick={setPlatform} />
        <Segment label="Status" items={filters} value={filter} onPick={setFilter} />
      </div>
      {data === null ? <p className="empty">{t('Loading…')}</p> : !rows.length ? <p className="empty">{t('No executor matches these filters.')}</p> : (
        <div className="grid three">
          {rows.map((e) => {
            const [tone, status] = statusOf(e), sunc = suncOf(e)
            return (
              <button type="button" className="card exec" key={e._id} aria-haspopup="dialog" onClick={() => setId(e._id)}
                onPointerEnter={() => { if (e.slug?.screenshots?.[0]) new Image().src = e.slug.screenshots[0] }}>{/* WEAO's server is slow to answer */}
                <Logo src={[e.slug?.logo, data.icons[e.title]]} size={44} />
                <span><b>{e.title}</b><small>{e.platform}{isExternal(e) && ' external'} · {e.version}</small></span>
                {config.recommended.includes(e.title) && <em>★ {t('We use this')}</em>}
                <span className="chips"><span className={tone}>{t(status)}</span><span>{t(priceOf(e))}</span>{sunc > 0 && <span>{sunc}% sUNC</span>}</span>
              </button>
            )
          })}
        </div>
      )}
      {versions.length > 0 && <p className="suggest">{t('Roblox versions')}: {versions.map(([k, x]) => `${k} ${x}`).join(' · ')}</p>}
      {open && <Info key={open._id} e={open} icon={data?.icons[open.title]} onClose={() => setId(null)} />}
    </div>
  )
}
