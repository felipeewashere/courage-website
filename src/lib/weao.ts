import { useEffect, useState } from 'react'

// Executor status from the WEAO tracker (weao.xyz). Sections, order, price and status follow WEAO's own site, so both
// lists always agree. Its purchase links are referral links and are not used.

export type Executor = {
  _id: string; title: string; version: string; updatedDate: string; platform: string; extype?: string; index?: number; hidden?: boolean
  free?: boolean; cost?: string; keysystem?: boolean; unlinked?: boolean; beta?: boolean; updateStatus?: boolean; hasIssues?: boolean
  detected?: boolean; hypemu?: boolean; possibleBanwave?: boolean; unknownDetection?: boolean; detectionReason?: string
  decompiler?: boolean; multiInject?: boolean; clientmods?: boolean; raknet?: boolean
  suncPercentage?: number; uncPercentage?: number; sunc?: { suncScrap?: string; suncKey?: string }
  websitelink?: string; discordlink?: string; slug?: { fullDescription?: string; logo?: string; owner?: string; screenshots?: string[] }
}
type Version = { version?: string }
type Versions = { Windows?: string; Mac?: string; Android?: string; iOS?: string; WindowsResponse?: Version; MacResponse?: Version }
type Data = { list: Executor[]; versions: Versions | null; icons: Record<string, string> }

const API = 'https://weao.xyz/api'
const ask = <T,>(url: string) => fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.json() as Promise<T> })

/** The tracker's list: first the copy shipped with the site, then live, again every minute while the page is open. */
export function useExecutors(): Data | null {
  const [data, setData] = useState<Data | null>(null)
  useEffect(() => {
    let open = true, fresh = false
    ask<Data>(`${import.meta.env.BASE_URL}data/executors.json`).then((d) => open && setData((now) => fresh && now ? { ...now, icons: d.icons } : d)).catch(() => {})
    const load = () => {
      if (document.hidden) return
      Promise.all([ask<Executor[]>(`${API}/status/exploits`), ask<Versions>(`${API}/versions/current`).catch(() => null)])
        .then(([list, versions]) => { if (open) { fresh = true; setData((now) => ({ list, versions: versions ?? now?.versions ?? null, icons: now?.icons ?? {} })) } })
        .catch(() => open && setData((now) => now ?? { list: [], versions: null, icons: {} }))
    }
    load()
    const timer = setInterval(load, 60_000)
    return () => { open = false; clearInterval(timer) }
  }, [])
  return data
}

const PLATFORMS = ['Windows', 'Mac', 'Android', 'iOS']
export const isExternal = (e: Executor) => ['wexternal', 'aexternal', 'iexternal', 'mexternal'].includes(e.extype ?? '')
/** WEAO's order: executors per platform, then externals per platform, each by its index. */
export const sorted = (list: Executor[]) => {
  const rank = (e: Executor) => (isExternal(e) ? 1e5 : 0) + PLATFORMS.indexOf(e.platform) * 1e4 + (e.index || 999)
  return list.filter((e) => !e.hidden).sort((a, b) => rank(a) - rank(b))
}
export const statusOf = (e: Executor) => e.hasIssues ? ['warn', 'Issues'] : e.updateStatus ? ['up', 'Updated'] : ['down', 'Not updated']
export const priceOf = (e: Executor) => e.unlinked ? 'Unlinked' : e.free ? (e.keysystem ? 'Key system' : 'Free') : e.cost || 'Paid'
/** WEAO only counts a sUNC score that has its report attached. */
export const suncOf = (e: Executor) => e.sunc?.suncScrap && e.sunc.suncKey ? e.suncPercentage || 0 : 0
export function detectionOf(e: Executor): [text: string, bad: boolean] {
  if (e.hypemu) return ['This exploit emulates Hyperion, but could be detected via other methods in the future.', false]
  if (e.possibleBanwave) return ['A banwave may be happening. Use at your own risk.', true]
  if (e.unknownDetection) return ['Detection status is unknown right now.', true]
  if (e.clientmods && e.detected) return ['This exploit bypasses client modification bans but potentially could cause bans in banwaves.', true]
  if (e.detected) return ['This exploit might be detected by Hyperion, use at your own risk.', true]
  return ['No known detection.', false]
}
/** WEAO's markdown description as plain lines. */
export const describe = (e: Executor) => /^No description currently/.test(e.slug?.fullDescription ?? '') ? [] : (e.slug?.fullDescription ?? '')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '').replace(/^!+\s*/gm, '').split(/\n+/).map((l) => l.replace(/^\*\s+/, '• ').trim()).filter(Boolean)
