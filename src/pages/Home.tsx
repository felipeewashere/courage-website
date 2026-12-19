import { Link } from 'react-router-dom'
import Dither from '../components/Dither'
import { config } from '../config'
import { useFile, useScripts } from '../lib/data'
import { useT } from '../lib/prefs'
import type { Executor } from '../lib/weao'
import { MovingGames } from './Games'
import { CopyLoader, Faq, Join, Plans } from './shared'

// The edge of the C in logo.png (256 x 256): in through the opening, around the inside, out, and around the outside.
const EDGE = 'M193.5 93.7L165.5 111.9C161.1 107.0 157.6 100.7 152.4 97.3C147.1 93.8 140.0 91.2 133.9 91.4C127.8 91.6 120.5 94.5 115.8 98.5C111.1 102.4 107.3 108.9 105.5 115.0C103.6 121.0 103.2 128.4 104.7 134.5C106.2 140.5 109.7 147.4 114.4 151.3C119.1 155.1 126.6 157.6 132.7 157.6C138.8 157.7 145.7 154.8 151.2 151.6C156.6 148.3 160.7 142.6 165.5 138.1L193.4 152.5C188.2 159.3 184.1 167.2 177.9 173.0C171.8 178.7 164.1 183.7 156.3 186.9C148.5 190.0 139.6 191.9 131.2 191.9C122.8 191.8 113.8 189.8 106.1 186.6C98.3 183.3 90.8 178.1 84.8 172.2C78.8 166.3 73.4 158.9 70.1 151.2C66.9 143.4 65.0 134.4 65.1 126.0C65.2 117.7 67.4 108.7 70.8 101.0C74.1 93.3 79.4 85.8 85.2 79.7C91.0 73.6 98.3 68.1 105.8 64.4C113.4 60.7 122.2 58.0 130.5 57.3C138.9 56.6 148.1 57.5 156.0 60.2C163.9 62.8 171.8 67.7 178.0 73.3C184.3 78.9 188.3 86.9 193.5 93.7Z'

/** The lettering of our banner: the folded C with light running along its edge, then the rest of the word. */
const Wordmark = () => (
  <h1 className="word" aria-label="Courage">
    <svg viewBox="62 54 141 141" aria-hidden="true">
      <image href={`${import.meta.env.BASE_URL}logo.png`} width="256" height="256" />
      <path d={EDGE} pathLength="100" /><path d={EDGE} pathLength="100" />
    </svg>
    <span aria-hidden="true">OURAGE</span>
  </h1>
)

export default function Home() {
  const t = useT(), rows = useScripts() ?? []
  const executors = useFile<{ list: Executor[] }>('data/executors.json', { list: [] })
  return (
    <>
      <section className="hero">
        <Dither />
        <Link className="tagline" to="/games">{t('{n} games supported', rows.length)} <b>→</b></Link>
        <Wordmark />
        <p className="sub">{t('Auto farm, raids, quests and bosses for the Roblox games you grind.')}</p>
        {config.loadstring ? <CopyLoader /> : <div className="row"><Link className="btn primary round" to="/pricing">{t('Get Courage')}</Link><Link className="btn round" to="/games">{t('View games')}</Link></div>}
        <p className="quiet"><Link to="/showcases">{t('Watch it in action')} →</Link><Link to="/executors">{t('Which executors work today')} →</Link></p>
      </section>
      <dl className="facts">
        <div><dd>{rows.length}</dd><dt>{t('Games')}</dt></div>
        <div><dd>{rows.reduce((a, s) => a + s.controls, 0).toLocaleString('en-US')}</dd><dt>{t('Features')}</dt></div>
        <div><dd>{executors?.list.length ?? 0}</dd><dt>{t('Executors tracked')}</dt></div>
      </dl>
      <MovingGames rows={rows} />
      <div className="wrap"><Plans /><Faq /><Join /></div>
    </>
  )
}
