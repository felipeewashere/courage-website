import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// ---- the hub menu, as recorded from the real script (Template/tools/script-ui, published by scripts/build-ui.mjs)
export type UiItem =
  | { t: 'toggle'; id: string; label: string; def?: boolean; key?: string; color?: string }
  | { t: 'slider'; id: string; label: string; min: number; max: number; def: number; suffix?: string; dec?: number }
  | { t: 'dropdown'; id: string; label: string; values: string[]; multi?: boolean; def?: string | string[] }
  | { t: 'input'; id: string; label: string; def?: string; ph?: string }
  | { t: 'color'; id: string; label: string; def?: string }
  | { t: 'button'; label: string }
  | { t: 'label'; text: string }
  | { t: 'divider' }
  | { t: 'dep'; on: string; equals?: unknown; items: UiItem[] }
export type UiGroup = { title: string; icon?: string; collapsed?: boolean; items?: UiItem[]; tabs?: { name: string; items: UiItem[] }[] }
export type UiPage = { name: string; left: UiGroup[]; right: UiGroup[] }
export type UiTab = { name: string; icon?: string; pinned?: boolean; pages?: UiPage[]; left?: UiGroup[]; right?: UiGroup[] }
export type Ui = { game: string; tabs: UiTab[] }

/** A game in the games list. `controls` is how many options its menu has, `top` a few of its groupboxes. */
export type Script = { id?: string; slug: string; name: string; controls: number; top?: string[]; cover_url?: string | null; sort_order?: number; published?: boolean }
/** One upload of our YouTube channels (public/data/showcases.json, written by scripts/fetch-data.mjs). */
export type Video = { id: string; title: string; published: string }

const cache = new Map<string, Promise<unknown>>()
const file = <T,>(path: string) => {
  if (!cache.has(path)) cache.set(path, fetch(import.meta.env.BASE_URL + path).then((r) => { if (!r.ok) throw new Error(path); return r.json() }))
  return cache.get(path) as Promise<T>
}

/** A published JSON file (public/data/..., public/ui/...). `null` while loading, `fallback` if it cannot be read. */
export function useFile<T>(path: string, fallback: T): T | null {
  const [data, setData] = useState<T | null>(null)
  useEffect(() => {
    let live = true
    file<T>(path).then((d) => live && setData(d)).catch(() => live && setData(fallback))
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])
  return data
}

/** The scripts list: from Supabase when connected and filled, otherwise the menus shipped with the site. */
export function useScripts(): Script[] | null {
  const [rows, setRows] = useState<Script[] | null>(null)
  useEffect(() => {
    let live = true
    const shipped = () => file<Script[]>('ui/index.json').then((d) => live && setRows(d)).catch(() => live && setRows([]))
    if (!supabase) { shipped(); return }
    supabase.from('scripts').select('id,slug,name,controls,cover_url,sort_order').eq('published', true).order('sort_order')
      .then(({ data, error }) => { if (!live) return; if (error || !data?.length) shipped(); else setRows(data as Script[]) })
    return () => { live = false }
  }, [])
  return rows
}

/** One game's menu: the row's `ui` in Supabase when it has one, otherwise the file shipped with the site. */
export async function loadUi(s: Script): Promise<Ui> {
  if (supabase && s.id) {
    const { data } = await supabase.from('scripts').select('ui').eq('id', s.id).maybeSingle()
    if (data?.ui?.tabs?.length) return data.ui as Ui
  }
  return file<Ui>(`ui/${s.slug}.json`)
}

const CONTROLS = new Set(['toggle', 'slider', 'dropdown', 'input', 'color', 'button'])
/** How many options a menu has (the number shown as "features"). */
export function countControls(v: unknown): number {
  if (Array.isArray(v)) return v.reduce((n: number, x) => n + countControls(x), 0)
  if (v && typeof v === 'object') return (CONTROLS.has((v as { t?: string }).t ?? '') ? 1 : 0) + countControls(Object.values(v))
  return 0
}
