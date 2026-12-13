// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { API_BASE } from './api'

export interface HistoryFeed {
  fields: string[]
  updated_at: string | null
  rows: (string | number | null)[][]
}

export const TYPES = [
  { id: 0, code: 'P', label: '衛星' },
  { id: 1, code: 'R', label: '火箭殘骸' },
  { id: 2, code: 'D', label: '碎片' },
  { id: 3, code: 'U', label: '不明' },
] as const

const DAY = 86400_000
export const EPOCH = Date.UTC(1957, 0, 1)
export const NEVER = 0x7fffffff

export interface History {
  n: number
  norad: Int32Array
  names: string[]
  owners: string[]
  sites: string[]
  type: Uint8Array
  orbit: Uint8Array
  launch: Int32Array
  decay: Int32Array
  updated: string | null
}

export function dayOf(t: number) {
  return Math.floor((t - EPOCH) / DAY)
}

export function timeOf(day: number) {
  return EPOCH + day * DAY
}

function orbitOf(period: number | null, apogee: number | null, perigee: number | null) {
  if (apogee === null || perigee === null) return 0
  const a = (apogee + perigee) / 2 + 6378
  if ((apogee - perigee) / (2 * a) >= 0.25) return 3
  if (period !== null && period >= 1400 && period <= 1500) return 2
  if (apogee < 2000) return 0
  return 1
}

let cache: Promise<History> | null = null

export function loadHistory(): Promise<History> {
  cache ??= fetch(`${API_BASE}/satellites/history`, { headers: { Accept: 'application/json' } })
    .then(async (r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return parse((await r.json()) as HistoryFeed)
    })
    .catch((e: unknown) => {
      cache = null
      throw e
    })
  return cache
}

export function parse(f: HistoryFeed): History {
  const k = Object.fromEntries(f.fields.map((x, i) => [x, i]))
  const n = f.rows.length
  const h: History = {
    n,
    norad: new Int32Array(n),
    names: new Array<string>(n),
    owners: new Array<string>(n),
    sites: new Array<string>(n),
    type: new Uint8Array(n),
    orbit: new Uint8Array(n),
    launch: new Int32Array(n),
    decay: new Int32Array(n),
    updated: f.updated_at,
  }
  f.rows.forEach((r, i) => {
    const num = (key: string) => (r[k[key]!] === null ? null : Number(r[k[key]!]))
    h.norad[i] = Number(r[k.norad_id!])
    h.names[i] = String(r[k.name!])
    h.owners[i] = String(r[k.owner!] ?? '')
    h.sites[i] = String(r[k.launch_site!] ?? '')
    const t = TYPES.find((x) => x.code === r[k.type!])
    h.type[i] = t ? t.id : 3
    h.orbit[i] = orbitOf(num('period_min'), num('apogee_km'), num('perigee_km'))
    h.launch[i] = dayOf(Date.parse(String(r[k.launch_date!])))
    const d = String(r[k.decay_date!] ?? '')
    h.decay[i] = d ? dayOf(Date.parse(d)) : NEVER
  })
  return h
}

export function inOrbit(h: History, i: number, day: number) {
  return h.launch[i]! <= day && h.decay[i]! > day
}

// yearly 回傳每年年底還在軌道上的數量，依軌道分類。今年用今天
export function yearly(h: History, today: number, by: 'orbit' | 'type' = 'orbit') {
  const first = 1957
  const last = new Date(timeOf(today)).getUTCFullYear()
  const years: number[] = []
  const rows: number[][] = []
  for (let y = first; y <= last; y++) {
    years.push(y)
    rows.push([0, 0, 0, 0])
  }
  for (let i = 0; i < h.n; i++) {
    const g = by === 'orbit' ? h.orbit[i]! : h.type[i]!
    const from = new Date(timeOf(h.launch[i]!)).getUTCFullYear()
    for (let y = Math.max(first, from); y <= last; y++) {
      const end = y === last ? today : dayOf(Date.UTC(y, 11, 31))
      if (h.launch[i]! <= end && h.decay[i]! > end) rows[y - first]![g]!++
    }
  }
  return { years, rows }
}

export function launchedBetween(h: History, from: number, to: number) {
  const out: number[] = []
  for (let i = 0; i < h.n; i++) if (h.launch[i]! >= from && h.launch[i]! <= to) out.push(i)
  return out
}

export function decayedBetween(h: History, from: number, to: number) {
  const out: number[] = []
  for (let i = 0; i < h.n; i++) if (h.decay[i]! >= from && h.decay[i]! <= to) out.push(i)
  return out
}

// 發射場的大約位置，用來畫發射軌跡
export const SITE_COORDS: Record<string, [number, number]> = {
  AFETR: [-80.6, 28.5],
  AFWTR: [-120.6, 34.7],
  JSC: [100.3, 40.96],
  TAISC: [111.6, 38.85],
  XICLF: [102.03, 28.25],
  WSC: [110.95, 19.61],
  YSLA: [121.0, 34.9],
  DLS: [123.0, 29.0],
  FRGUI: [-52.77, 5.24],
  TYMSC: [63.3, 45.9],
  VOSTO: [128.33, 51.88],
  PLMSC: [40.6, 62.9],
  SRILR: [80.23, 13.72],
  RLLB: [177.86, -39.26],
  TANSC: [130.97, 30.4],
  KSCUT: [131.08, 31.25],
  STARB: [-97.16, 25.99],
  NSC: [127.54, 34.43],
  WLPIS: [-75.47, 37.94],
  KODAK: [-152.34, 57.43],
  KYMSC: [45.8, 48.6],
  SNMLP: [40.2, -2.9],
  SVOB: [128.3, 51.4],
  OREN: [59.85, 51.2],
}
