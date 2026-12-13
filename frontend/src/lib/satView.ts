// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { intlLocale, t } from '../i18n'
import type { Layer } from './satGlobe'
import {
  COUNTRIES,
  ERAS,
  GROUPS,
  ISS,
  OBSERVER,
  ORBITS,
  TAIWAN_OWNER,
  type Meta,
} from './satellites'

export type ColorBy = 'orbit' | 'country' | 'group' | 'era'

export const TAIWAN_COLOR = '#ffd06b'
export const ISS_COLOR = '#ffffff'
export const SPEEDS = [1, 10, 60, 300]
export const HISTORY_SPEEDS = [
  { v: 86400, t: '1 天/秒', short: '1 天' },
  { v: 7 * 86400, t: '1 週/秒', short: '1 週' },
  { v: 30 * 86400, t: '1 月/秒', short: '1 月' },
  { v: 365 * 86400, t: '1 年/秒', short: '1 年' },
]
export const RANGE_MIN = 3 * 1440

export const PICKS: {
  norad: number
  label: string
  note: string
  icon: string
  flag: 'tw' | 'cn' | 'us' | 'intl'
}[] = [
  {
    norad: ISS,
    label: '國際太空站',
    note: '有人駐守的太空站',
    icon: 'rocket_launch',
    flag: 'intl',
  },
  { norad: 48274, label: '天宮太空站', note: '中國的太空站', icon: 'rocket_launch', flag: 'cn' },
  { norad: 20580, label: '哈伯太空望遠鏡', note: '1990 年升空', icon: 'flare', flag: 'us' },
  {
    norad: 42920,
    label: '福衛五號',
    note: '臺灣自製的光學遙測衛星',
    icon: 'satellite_alt',
    flag: 'tw',
  },
  { norad: 58017, label: '獵風者', note: '臺灣的氣象衛星', icon: 'satellite_alt', flag: 'tw' },
  {
    norad: 44349,
    label: '福衛七號',
    note: '六顆一組的氣象衛星',
    icon: 'satellite_alt',
    flag: 'tw',
  },
]

export interface Filters {
  orbits: boolean[]
  countries: boolean[]
  groups: boolean[]
  onlyTaiwan: boolean
  onlyOverhead: boolean
  launchDay: string | null
}

export function allFilters(): Filters {
  return {
    orbits: ORBITS.map(() => true),
    countries: COUNTRIES.map(() => true),
    groups: GROUPS.map(() => true),
    onlyTaiwan: false,
    onlyOverhead: false,
    launchDay: null,
  }
}

const NAV = new Set([4, 5, 6, 7])

export const PRESETS = [
  { id: 'all', label: '全部' },
  { id: 'starlink', label: '星鏈' },
  { id: 'nav', label: '導航衛星' },
  { id: 'station', label: '太空站' },
  { id: 'geo', label: '同步軌道' },
  { id: 'taiwan', label: '臺灣的衛星' },
] as const

export type PresetId = (typeof PRESETS)[number]['id']

export function presetFilters(id: PresetId): Filters {
  const f = allFilters()
  if (id === 'starlink') f.groups = GROUPS.map((g) => g.id === 0)
  if (id === 'nav') f.groups = GROUPS.map((g) => NAV.has(g.id))
  if (id === 'station') f.groups = GROUPS.map((g) => g.id === 9)
  if (id === 'geo') f.orbits = ORBITS.map((o) => o.id === 2)
  if (id === 'taiwan') f.onlyTaiwan = true
  return f
}

export function isDefault(f: Filters) {
  return (
    !f.onlyTaiwan &&
    !f.onlyOverhead &&
    !f.launchDay &&
    f.orbits.every(Boolean) &&
    f.countries.every(Boolean) &&
    f.groups.every(Boolean)
  )
}

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

// KINDS 是 Space-Track 物體的分類。0 是運作中的衛星，顏色跟著上色方式
export const KINDS: { label: string; color: string; layer: Layer }[] = [
  { label: '運作中的衛星', color: '', layer: 'satellites' },
  { label: '火箭殘骸', color: '#c08a52', layer: 'rocketBodies' },
  { label: '碎片', color: '#7d8590', layer: 'debris' },
  { label: '停用的衛星', color: '#5f7d9c', layer: 'inactive' },
]

export function colorOf(m: Meta, i: number, by: ColorBy): string {
  if (m.norad[i] === ISS) return ISS_COLOR
  if (m.kind[i]) return KINDS[m.kind[i]!]!.color
  if (by === 'country') return COUNTRIES[m.country[i]!]!.color
  if (by === 'group') return GROUPS[m.group[i]!]!.color
  if (by === 'era') return ERAS[m.era[i]!]!.color
  if (m.owners[i] === TAIWAN_OWNER) return TAIWAN_COLOR
  return ORBITS[m.orbit[i]!]!.color
}

export function buildColors(m: Meta, by: ColorBy): Float32Array {
  const n = m.norad.length
  const out = new Float32Array(n * 3)
  const orbit = ORBITS.map((o) => hex(o.color))
  const country = COUNTRIES.map((c) => hex(c.color))
  const group = GROUPS.map((g) => hex(g.color))
  const era = ERAS.map((e) => hex(e.color))
  const tw = hex(TAIWAN_COLOR)
  const iss = hex(ISS_COLOR)
  const kinds = KINDS.map((k) => (k.color ? hex(k.color) : null))
  for (let i = 0; i < n; i++) {
    let c =
      by === 'country'
        ? country[m.country[i]!]!
        : by === 'group'
          ? group[m.group[i]!]!
          : by === 'era'
            ? era[m.era[i]!]!
            : orbit[m.orbit[i]!]!
    if (by === 'orbit' && m.owners[i] === TAIWAN_OWNER) c = tw
    if (m.kind[i]) c = kinds[m.kind[i]!]!
    if (m.norad[i] === ISS) c = iss
    out[i * 3] = c[0]
    out[i * 3 + 1] = c[1]
    out[i * 3 + 2] = c[2]
  }
  return out
}

export function buildMask(
  m: Meta,
  f: Filters,
  overhead: Set<number> | null,
  show: boolean[] = [true, false, false, false],
) {
  const n = m.norad.length
  const mask = new Uint8Array(n)
  let count = 0
  for (let i = 0; i < n; i++) {
    let ok: boolean
    if (!show[m.kind[i]!]) ok = false
    else if (f.onlyOverhead && !overhead?.has(i)) ok = false
    else if (f.launchDay) ok = m.launch[i]!.slice(5) === f.launchDay
    else if (f.onlyTaiwan) ok = m.owners[i] === TAIWAN_OWNER
    else
      ok =
        !!f.orbits[m.orbit[i]!] &&
        !!f.countries[m.country[i]!] &&
        (!!m.kind[i] || !!f.groups[m.group[i]!])
    if (ok) {
      mask[i] = 255
      count++
    }
  }
  return { mask, count }
}

export function tally(m: Meta) {
  const orbit = ORBITS.map(() => 0)
  const country = COUNTRIES.map(() => 0)
  const group = GROUPS.map(() => 0)
  const era = ERAS.map(() => 0)
  let taiwan = 0
  for (let i = 0; i < m.norad.length; i++) {
    if (m.kind[i]) continue
    orbit[m.orbit[i]!]!++
    country[m.country[i]!]!++
    group[m.group[i]!]!++
    era[m.era[i]!]!++
    if (m.owners[i] === TAIWAN_OWNER) taiwan++
  }
  return { orbit, country, group, era, taiwan }
}

export const PLACES = [
  { id: 'tw', label: '臺灣中心', lat: OBSERVER.lat, lon: OBSERVER.lon },
  { id: 'tpe', label: '臺北市', lat: 25.04, lon: 121.56 },
  { id: 'ntpc', label: '新北市', lat: 25.01, lon: 121.46 },
  { id: 'kee', label: '基隆市', lat: 25.13, lon: 121.74 },
  { id: 'tyn', label: '桃園市', lat: 24.99, lon: 121.3 },
  { id: 'hsz', label: '新竹市', lat: 24.81, lon: 120.97 },
  { id: 'hsq', label: '新竹縣', lat: 24.83, lon: 121.01 },
  { id: 'mia', label: '苗栗縣', lat: 24.56, lon: 120.82 },
  { id: 'txg', label: '臺中市', lat: 24.15, lon: 120.67 },
  { id: 'cha', label: '彰化縣', lat: 24.08, lon: 120.54 },
  { id: 'nan', label: '南投縣', lat: 23.91, lon: 120.68 },
  { id: 'yun', label: '雲林縣', lat: 23.71, lon: 120.43 },
  { id: 'cyi', label: '嘉義市', lat: 23.48, lon: 120.45 },
  { id: 'cyq', label: '嘉義縣', lat: 23.46, lon: 120.25 },
  { id: 'tnn', label: '臺南市', lat: 22.99, lon: 120.21 },
  { id: 'khh', label: '高雄市', lat: 22.63, lon: 120.3 },
  { id: 'pif', label: '屏東縣', lat: 22.67, lon: 120.49 },
  { id: 'ila', label: '宜蘭縣', lat: 24.75, lon: 121.75 },
  { id: 'hua', label: '花蓮縣', lat: 23.99, lon: 121.6 },
  { id: 'ttt', label: '臺東縣', lat: 22.76, lon: 121.14 },
  { id: 'peh', label: '澎湖縣', lat: 23.57, lon: 119.58 },
  { id: 'kin', label: '金門縣', lat: 24.43, lon: 118.32 },
  { id: 'lie', label: '連江縣', lat: 26.16, lon: 119.95 },
] as const

export interface Place {
  label: string
  lat: number
  lon: number
}

export function taipeiDay(t: number) {
  const s = new Date(t + 8 * 3600_000).toISOString()
  return { md: s.slice(5, 10), y: Number(s.slice(0, 4)), key: s.slice(0, 10) }
}

// dailyPick 依日期挑一顆不屬於大型星座的衛星，同一天每個人看到的都一樣
export function dailyPick(m: Meta, key: string): number | null {
  const pool: number[] = []
  for (let i = 0; i < m.norad.length; i++) {
    if (
      !m.kind[i] &&
      GROUPS[m.group[i]!]!.label === '其他' &&
      m.launch[i] &&
      !/^\d|OBJECT|DEB/.test(m.names[i]!)
    )
      pool.push(i)
  }
  if (!pool.length) return null
  let h = 2166136261
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return pool[(h >>> 0) % pool.length]!
}

export function launchedOn(m: Meta, md: string) {
  const years = new Set<string>()
  let n = 0
  for (let i = 0; i < m.launch.length; i++) {
    if (!m.kind[i] && m.launch[i]!.slice(5) === md) {
      n++
      years.add(m.launch[i]!.slice(0, 4))
    }
  }
  const sorted = [...years].sort()
  return { n, years: sorted.length, first: sorted[0] ?? null }
}

export const SIZES = [1, 1.5, 2, 3]

const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北']

export function compass(az: number) {
  return t(DIRS[Math.round((((az % 360) + 360) % 360) / 45) % 8]!)
}

export const num = (v: number, d = 0) =>
  v.toLocaleString(intlLocale.value, { maximumFractionDigits: d, minimumFractionDigits: d })

export const fmt = (ms: number, opts: Intl.DateTimeFormatOptions) =>
  new Date(ms).toLocaleString(intlLocale.value, { timeZone: 'Asia/Taipei', hour12: false, ...opts })

export type Layers = Record<Layer, boolean>

export const LAYERS: { id: Layer; label: string }[] = [
  { id: 'satellites', label: '衛星' },
  { id: 'stations', label: '太空站 3D 模型' },
  { id: 'launches', label: '發射軌跡' },
  { id: 'rocketBodies', label: '火箭殘骸' },
  { id: 'debris', label: '碎片' },
  { id: 'inactive', label: '停用的衛星' },
  { id: 'orbits', label: '軌道線' },
  { id: 'stars', label: '恆星' },
  { id: 'constellations', label: '星座連線' },
  { id: 'sunMoon', label: '太陽和月亮' },
  { id: 'dayNight', label: '真實晝夜' },
  { id: 'lockSpin', label: '鎖定地球自轉' },
  { id: 'borders', label: '國界線' },
]

const LAYER_KEY = 'sat-layers'
const LAYER_VERSION = 2

export function loadLayers(): Layers {
  const base: Layers = {
    satellites: true,
    stations: true,
    launches: true,
    rocketBodies: true,
    debris: false,
    inactive: true,
    orbits: false,
    stars: true,
    constellations: false,
    sunMoon: true,
    dayNight: true,
    lockSpin: true,
    borders: false,
  }
  try {
    const saved = JSON.parse(localStorage.getItem(LAYER_KEY) ?? '{}') as Partial<Layers> & {
      v?: number
    }
    for (const k of Object.keys(base) as Layer[]) {
      if (saved.v !== LAYER_VERSION && (k === 'rocketBodies' || k === 'inactive')) continue
      if (typeof saved[k] === 'boolean') base[k] = saved[k]
    }
  } catch {
    return base
  }
  return base
}

export function saveLayers(l: Layers) {
  try {
    localStorage.setItem(LAYER_KEY, JSON.stringify({ ...l, v: LAYER_VERSION }))
  } catch {
    return
  }
}
