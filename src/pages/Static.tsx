import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ScrollText } from 'lucide'
import { Icon } from '../components/icons'
import { Rise } from '../components/motion'
import { config } from '../config'
import { still } from '../lib/motion'
import { useT } from '../lib/prefs'
import { CopyLoader, Faq, PageHead, Plans } from './shared'

export const Pricing = () => <div className="page"><Plans />{config.loadstring && <CopyLoader />}<Faq /></div>

type Doc = { title: string; updated: string; notice: string; body: [title: string, text: string | [string, ReactNode][]][] }
const to = (url: string, text: string) => <a href={url} target="_blank" rel="noreferrer">{text}</a>

const docs: Record<'tos' | 'privacy', Doc> = {
  tos: {
    title: 'Terms of Service', updated: 'December 19, 2026',
    notice: 'By using our scripts or services, you acknowledge these rules and agree to follow them. Staff reserve the right to remove access from users who violate the rules.',
    body: [
      ['Server Rules', [
        ['Respect Everyone', 'Treat members with respect. Harassment, hate speech, discrimination, and personal attacks are not allowed.'],
        ['No Spam', 'Avoid message flooding, repeated content, excessive mentions, or unnecessary pings.'],
        ['NSFW Content', 'Keep inappropriate or NSFW content restricted to channels specifically designated for it.'],
        ['No Advertising', 'Advertising other Discord servers, Roblox hubs, services, or competing projects is not permitted without staff approval.'],
        ['Official Guidelines', <>{to('https://discord.com/terms', 'Discord Terms of Service')}, {to('https://discord.com/guidelines', 'Discord Community Guidelines')}, {to('https://en.help.roblox.com/hc/en-us/articles/115004647846', 'Roblox Terms of Use')}</>],
      ]],
      ['Script Rules', [
        ['Stability Disclaimer', 'Scripts may stop working or become unstable at any time due to game updates, anti-cheat changes, Roblox updates, or loss of support. This is expected and does not qualify for a refund.'],
        ['Use Our Scripts Separately', 'Do not run Remote Spy, Cobalt, Infinite Yield, or similar tools alongside our scripts unless explicitly permitted.'],
        ['Auto-Execute Responsibility', 'Make sure your executor is configured correctly. Running other scripts or hubs simultaneously may cause conflicts or trigger detections. Any consequences caused by your own setup are your responsibility.'],
        ['Updates & Support', 'Compatibility can change without notice. We are not responsible for issues caused by third-party executors, scripts, exploits, or game updates.'],
      ]],
      ['Staff Authority', 'Our staff team reserves the right to take action against any member, including banning them, whenever deemed necessary.'],
      ['Unauthorized Sharing', 'Sharing, distributing, or leaking scripts belonging to our hub without permission is strictly forbidden.'],
      ['Unjustified Complaints', 'Deliberate or unreasonable attacks against our scripts, products, or customers may result in disciplinary action or a permanent ban.'],
      ['Support & Refunds', 'We reserve the right to modify, limit, or discontinue support at any time. All purchases are final. Refunds and subscription transfers are not available.'],
      ['Key Security', 'Selling, trading, transferring, or sharing access keys without prior authorization is prohibited and may lead to a permanent ban.'],
      ['Code Theft & Reverse Engineering', 'Copying, modifying, reverse engineering, or reusing our scripts without authorization is strictly prohibited.'],
      ['Third-Party Script Usage', 'Running our scripts alongside other hubs or competing scripts at the same time is not permitted and may result in a ban.'],
      ['Policy Changes', 'We reserve the right to introduce new rules or amend existing ones whenever necessary. Members are responsible for keeping up with any changes.'],
    ],
  },
  // A draft. Have it checked before launch.
  privacy: {
    title: 'Privacy Policy', updated: 'December 19, 2026',
    notice: 'This website has no accounts and sets no tracking cookies.',
    body: [
      ['This website', 'Your theme, language and currency are kept in your own browser. Fonts load from Google Fonts, game pictures from Roblox, executor status and logos from WEAO, and video pictures from YouTube. A video itself loads only after you press play.'],
      ['Payments', 'SellAuth handles checkout. The email you type before it goes straight to them; this website does not keep it. We receive your order, email and key from them, never your card details. Their privacy policy covers what they collect.'],
      ['The script', 'The key system checks your key so it cannot be shared. If the script detects tampering, it reports the key involved so it can be blacklisted.'],
      ['Removal', 'To have your order details removed, open a ticket in the Discord server.'],
    ],
  },
}

const nth = (i: number) => String(i + 1).padStart(2, '0')

export function Legal({ doc }: { doc: keyof typeof docs }) {
  const t = useT(), d = docs[doc], [at, setAt] = useState(0)
  useEffect(() => { // marks the section being read in the contents
    const cards = [...document.querySelectorAll('.rule')]
    const io = new IntersectionObserver((list) => list.forEach((e) => e.isIntersecting && setAt(cards.indexOf(e.target))), { rootMargin: '-120px 0px -80% 0px' })
    cards.forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [])
  return (
    <div className="page legal">
      <header><small>{t('Legal')}</small><h1>{t(d.title)}</h1><p>{t('Last updated {n}', d.updated)}</p></header>
      <div className="notice"><Icon node={ScrollText} size={18} /><p>{d.notice}</p></div>
      <nav aria-label={t('Contents')}>
        <b>{t('Contents')}</b>
        {d.body.map(([title], i) => (
          <button type="button" key={title} className={i === at ? 'on' : ''} onClick={() => document.querySelectorAll('.rule')[i].scrollIntoView({ behavior: still ? 'auto' : 'smooth' })}><i>{nth(i)}</i>{title}</button>
        ))}
      </nav>
      <div>
        {d.body.map(([title, text], i) => (
          <Rise key={title} className="rule">
            <i aria-hidden="true">{nth(i)}</i>
            <div><h2>{title}</h2>{typeof text === 'string' ? <p>{text}</p> : <dl>{text.map(([name, x]) => <div key={name}><dt>{name}</dt><dd>{x}</dd></div>)}</dl>}</div>
          </Rise>
        ))}
      </div>
    </div>
  )
}

export function NotFound() {
  const t = useT()
  return (
    <div className="page lost">
      <div className="cat" role="img" aria-label="The Courage cat, startled" />
      <PageHead title={t('Page not found')}><p>{t('This page does not exist or has moved.')}</p></PageHead>
      <div className="row"><Link className="btn primary" to="/">{t('Go home')}</Link><Link className="btn" to="/games">{t('Games')}</Link></div>
    </div>
  )
}
