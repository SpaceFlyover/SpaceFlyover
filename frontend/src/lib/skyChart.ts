// SpaceFlyover
// Copyright (C) 2026 雲際科技工作室(CLOUDXACT STUDIO)
// SPDX-License-Identifier: AGPL-3.0-only

import { planetXYZ } from './spaceData'
import { BODY } from './spaceBodies'

export const SIGN_NAMES = [
  '白羊',
  '金牛',
  '雙子',
  '巨蟹',
  '獅子',
  '處女',
  '天秤',
  '天蠍',
  '射手',
  '摩羯',
  '水瓶',
  '雙魚',
]

const SIGN_HOUSES = [
  '白羊宮',
  '金牛宮',
  '雙子宮',
  '巨蟹宮',
  '獅子宮',
  '處女宮',
  '天秤宮',
  '天蠍宮',
  '射手宮',
  '摩羯宮',
  '水瓶宮',
  '雙魚宮',
]

export interface ChartPoint {
  id: string
  name: string
  lon: number
  retro: boolean
}

const PLANETS: [string, string][] = [
  ['mercury', '水星'],
  ['venus', '金星'],
  ['mars', '火星'],
  ['jupiter', '木星'],
  ['saturn', '土星'],
  ['uranus', '天王星'],
  ['neptune', '海王星'],
  ['pluto', '冥王星'],
]

export const TAIPEI = { lat: 25.033, lon: 121.5654 }

const RAD = Math.PI / 180
const sind = (d: number) => Math.sin(d * RAD)
const cosd = (d: number) => Math.cos(d * RAD)
const atan2d = (y: number, x: number) => Math.atan2(y, x) / RAD

export interface Angles {
  asc: number
  mc: number
  houses: number[]
}

function centuries(t: number) {
  return (t / 86400_000 + 2440587.5 - 2451545) / 36525
}

// angles 回傳上升點、天頂和 Placidus 制的十二宮起點，單位是黃經度數
export function angles(t: number, place = TAIPEI): Angles {
  const T = centuries(t)
  const eps = 23.4393 - 0.013 * T
  const ramc = wrap(280.46061837 + 360.98564736629 * T * 36525 + place.lon)
  const mc = wrap(atan2d(sind(ramc), cosd(ramc) * cosd(eps)))
  const asc = wrap(
    atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + Math.tan(place.lat * RAD) * sind(eps))),
  )
  const onRA = (ra: number) => wrap(atan2d(sind(ra), cosd(ra) * cosd(eps)))
  const cusp = (above: boolean, f: number) => {
    let lon = wrap(mc + (above ? 90 : 180) * f)
    for (let k = 0; k < 30; k++) {
      const dec = Math.asin(sind(eps) * sind(lon)) / RAD
      const x = -Math.tan(place.lat * RAD) * Math.tan(dec * RAD)
      const sda = Math.acos(Math.max(-1, Math.min(1, x))) / RAD
      lon = onRA(ramc + (above ? sda * f : sda + (180 - sda) * f))
    }
    return lon
  }
  const h11 = cusp(true, 1 / 3)
  const h12 = cusp(true, 2 / 3)
  const h2 = cusp(false, 1 / 3)
  const h3 = cusp(false, 2 / 3)
  const first = [asc, h2, h3, wrap(mc + 180), wrap(h11 + 180), wrap(h12 + 180)]
  return { asc, mc, houses: [...first, ...first.map((d) => wrap(d + 180))] }
}

export function houseOf(lon: number, houses: number[]): number {
  for (let k = 0; k < 12; k++) {
    const a = houses[k]!
    const span = wrap(houses[(k + 1) % 12]! - a)
    if (wrap(lon - a) < span) return k + 1
  }
  return 1
}

export const ASPECTS = [
  { name: '合', deg: 0, orb: 8 },
  { name: '六合', deg: 60, orb: 4 },
  { name: '刑', deg: 90, orb: 6 },
  { name: '拱', deg: 120, orb: 6 },
  { name: '沖', deg: 180, orb: 8 },
]

export interface Aspect {
  a: string
  b: string
  name: string
  orb: number
}

export function aspects(points: ChartPoint[]): Aspect[] {
  const out: Aspect[] = []
  const list = points.filter((p) => p.id !== 'node')
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const d = Math.abs(((list[i]!.lon - list[j]!.lon + 540) % 360) - 180)
      for (const asp of ASPECTS) {
        const orb = Math.abs(d - asp.deg)
        if (orb <= asp.orb) out.push({ a: list[i]!.id, b: list[j]!.id, name: asp.name, orb })
      }
    }
  }
  return out
}

const wrap = (d: number) => ((d % 360) + 360) % 360
const HALF_DAY = 43_200_000

// chart 回傳某個時刻從地球看到的太陽、月亮和行星黃經，以當時的春分點起算
// 前後半天的黃經變小就是逆行
export function chart(t: number): ChartPoint[] {
  const before = longitudes(t - HALF_DAY)
  const after = longitudes(t + HALF_DAY)
  return longitudes(t).map((p, k) => {
    const move = ((after[k]!.lon - before[k]!.lon + 540) % 360) - 180
    return { ...p, retro: p.id === 'node' ? true : move < 0 }
  })
}

function longitudes(t: number): { id: string; name: string; lon: number }[] {
  const days = t / 86400_000 + 2440587.5 - 2451545
  const prec = (1.3969 * days) / 36525
  const e = planetXYZ(BODY.get('earth')!.orbit!, t)
  const lonOf = (x: number, y: number) => wrap((Math.atan2(y, x) * 180) / Math.PI + prec)
  const M = ((134.963 + 13.064993 * days) * Math.PI) / 180
  const moon = wrap(218.316 + 13.176396 * days + 6.289 * Math.sin(M))
  return [
    { id: 'sun', name: '太陽', lon: lonOf(-e[0], -e[1]) },
    { id: 'moon', name: '月亮', lon: moon },
    ...PLANETS.map(([id, name]) => {
      const p = planetXYZ(BODY.get(id)!.orbit!, t)
      return { id, name, lon: lonOf(p[0] - e[0], p[1] - e[1]) }
    }),
    { id: 'node', name: '北交點', lon: wrap(125.04452 - 1934.136261 * (days / 36525)) },
  ]
}

export function signOf(lon: number): { sign: string; deg: number } {
  const k = Math.floor(wrap(lon) / 30)
  return { sign: SIGN_HOUSES[k]!, deg: Math.floor(wrap(lon) - k * 30) }
}
