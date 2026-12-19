import { useSyncExternalStore } from 'react'
import { words } from './i18n'
import { schemeVars, schemes } from './themes'

// The visitor's theme, language and currency (the buttons in the top bar). Kept in this browser only.

const KEY = 'courage'
export const languages: Record<string, string> = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', pt: 'Português', ru: 'Русский' }
export const currencies = ['EUR', 'USD', 'GBP', 'CAD', 'AUD', 'BRL', 'MXN', 'TRY', 'PLN', 'INR', 'PHP', 'JPY']
type Prefs = { theme: string; lang: string; currency: string }

const read = (): Prefs => {
  const first = { theme: 'Dark', lang: 'en', currency: 'EUR' }
  try {
    const saved = { ...first, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs> }
    return { theme: ['System', 'Dark'].includes(saved.theme) || schemes[saved.theme] ? saved.theme : first.theme,
      lang: languages[saved.lang] ? saved.lang : first.lang, currency: currencies.includes(saved.currency) ? saved.currency : first.currency }
  } catch { return first }
}

let prefs = read()
const listeners = new Set<() => void>()
const light = matchMedia('(prefers-color-scheme: light)')

/** The colour scheme in use: "Dark" is the hub's own, "System" follows the visitor's device. */
export const schemeOf = (theme: string) => theme === 'Dark' ? 'Courage' : theme === 'System' ? (light.matches ? 'Light' : 'Courage') : theme

function apply() {
  const root = document.documentElement, scheme = schemeOf(prefs.theme)
  for (const [k, v] of Object.entries(schemeVars(scheme))) root.style.setProperty(k, v)
  root.dataset.scheme = scheme
  root.lang = prefs.lang
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', schemes[scheme][0])
}
export function setPrefs(next: Partial<Prefs>) {
  prefs = { ...prefs, ...next }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* private window: it lasts until the tab closes */ }
  apply()
  listeners.forEach((fn) => fn())
}
light.addEventListener('change', () => { if (prefs.theme === 'System') setPrefs({}) })
apply()

export const usePrefs = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn) }, () => prefs)

/** Translates one of the site's own sentences (the English text is the key); {n} is replaced by `n`. */
export function useT() {
  const { lang } = usePrefs()
  return (text: string, n?: number | string) => (words[lang]?.[text] ?? text).replace('{n}', typeof n === 'number' ? n.toLocaleString(lang) : n ?? '')
}
