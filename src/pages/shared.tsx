import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, Check, Copy, Plus, Search } from 'lucide'
import { Brand, Icon } from '../components/icons'
import Modal from '../components/Modal'
import { Rise } from '../components/motion'
import { config } from '../config'
import { useFile } from '../lib/data'
import { usePrefs, useT } from '../lib/prefs'

/** Centred page title with something under it. */
export const PageHead = ({ title, children }: { title: string; children?: ReactNode }) => <header className="title"><h1>{title}</h1>{children}</header>

export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="search"><Icon node={Search} size={15} />
      <input type="search" placeholder={label} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

/** The loader line with a copy button. Only shown once `loadstring` is set in config.ts. */
export function CopyLoader() {
  const [copied, setCopied] = useState(false)
  return (
    <div className="loader">
      <code>{config.loadstring}</code>
      <button className="btn" aria-label="Copy the loader" onClick={() => { navigator.clipboard.writeText(config.loadstring); setCopied(true) }}><Icon node={copied ? Check : Copy} size={15} /></button>
    </div>
  )
}

/** Writes a price in euros in the visitor's currency, or exactly as it is charged. */
function useMoney() {
  const { currency, lang } = usePrefs(), rates = useFile<Record<string, number>>('data/rates.json', { USD: 1 })
  return (eur: number, exact = false) => {
    const rate = !exact && currency !== 'EUR' && rates?.EUR && rates[currency] / rates.EUR
    return (rate ? '≈ ' : '') + new Intl.NumberFormat(lang, { style: 'currency', currency: rate ? currency : 'EUR', currencyDisplay: 'narrowSymbol' }).format(eur * (rate || 1))
  }
}

/** Asks for the buyer's email, then goes to SellAuth's checkout with the plan and the email filled in. The shop charges
    euros whatever currency the visitor picked, so this window shows euros. */
function Purchase({ plan, onClose }: { plan: typeof config.plans[number]; onClose: () => void }) {
  const t = useT(), money = useMoney(), email = useRef<HTMLInputElement>(null)
  useEffect(() => email.current!.focus(), [])
  const go = (e: FormEvent) => {
    e.preventDefault()
    location.href = `${config.shop}/checkout-link?${new URLSearchParams({
      'cart[0][productId]': `${plan.product}`, 'cart[0][variantId]': `${plan.variant}`, 'cart[0][quantity]': '1', email: email.current!.value, currency: 'EUR' })}`
  }
  return (
    <Modal className="buy" label={t('Purchase')} onClose={onClose}>
      <form onSubmit={go}>
        <h2>Courage {t(plan.name)}</h2>
        <p className="price">{money(plan.eur, true)}<small>{t(plan.period)}</small></p>
        <label>{t('Your email')}<input ref={email} type="email" required pattern=".+@.+[.].+" maxLength={254} autoComplete="email" placeholder="you@example.com" /></label>
        <small>{t('Your order is sent here, so check the spelling.')}</small>
        <button className="btn primary">{t('Continue to checkout')}<Icon node={ArrowRight} size={15} /></button>
      </form>
    </Modal>
  )
}

export function Plans() {
  const t = useT(), money = useMoney(), stock = useFile<Record<string, number>>('data/stock.json', {}), [buying, setBuying] = useState<typeof config.plans[number] | null>(null)
  return (
    <section className="plans" id="pricing">
      <header><small>{t('Pricing')}</small><h2>{t('Pick Your Plan')}</h2><p>{t('Both plans unlock every supported game.')}</p></header>
      <div>
        {config.plans.map((p) => (
          <Rise key={p.id} className={p.popular ? 'plan popular' : 'plan'}>
            {p.popular && <em>{t('Most popular')}</em>}
            <h3>{t(p.name)}</h3>
            <p className="price">{money(p.eur)}<small>{t(p.period)}</small></p>
            <p className="about">{t(p.about)}{stock?.[p.product] !== undefined && ` · ${stock[p.product] ? t('{n} in stock', stock[p.product]) : t('Out of stock')}`}</p>
            <ul>{p.points.map((x) => <li key={x}><i><Icon node={Check} size={10} /></i>{t(x)}</li>)}</ul>
            {config.checkout
              ? <button aria-haspopup="dialog" onClick={() => setBuying(p)}>{t('Purchase')}</button>
              : <button onClick={() => open(config.discord, '_blank', 'noopener')}>{t('Join the Discord')}</button>}
          </Rise>
        ))}
      </div>
      {buying && <Purchase plan={buying} onClose={() => setBuying(null)} />}
    </section>
  )
}

export function Faq() {
  const t = useT()
  return (
    <section className="faq" id="faq">
      <header><small>FAQ</small><h2>{t('Frequently asked questions')}</h2></header>
      <div>{config.faq.map(([question, answer], i) => <details key={i} name="faq"><summary>{question}<Icon node={Plus} size={17} /></summary><p>{answer}</p></details>)}</div>
    </section>
  )
}

export function Join() {
  const t = useT()
  return (
    <Rise className="join">
      <div>
        <p><i><Brand name="discord" size={20} /></i>{t('Community')}</p>
        <h2>{t('Join the community')}</h2>
        <p>{t('Updates, support and suggestions, all in one place.')}</p>
      </div>
      <a href={config.discord} target="_blank" rel="noreferrer"><Brand name="discord" size={17} />{t('Join the Discord')}</a>
    </Rise>
  )
}
